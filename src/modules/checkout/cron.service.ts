import { and, eq, inArray, isNull, lte, sql } from "drizzle-orm";
import { withTransaction } from "@/db";
import {
  carts,
  inventoryLevels,
  orders,
  products,
  productVariants,
  stockReservations,
  wishlists,
} from "@/db/schema";
import { writeAuditLog } from "@/lib/audit";
import { mutateWalletInTx } from "@/modules/wallet/wallet.service";

/**
 * Releases expired X-minute checkout stock reservations, auto-cancels unpaid
 * `pending_delivery_fee` / `pending` orders (refunding any wallet credit/coins),
 * and purges stale 30-day guest carts and wishlists.
 */
export async function runReservationExpiryAndCleanup() {
  const now = new Date();
  const staleGuestCutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  return withTransaction(async (tx) => {
    // 1. Claim expired active reservations with FOR UPDATE SKIP LOCKED to prevent double-restock
    const expiredResult = await tx.execute(
      sql`SELECT id, variant_id, warehouse_id, order_id, quantity
          FROM stock_reservations
          WHERE status = 'active' AND expires_at <= ${now}
          ORDER BY variant_id ASC
          FOR UPDATE SKIP LOCKED`
    );

    const expired = expiredResult.rows as Array<{
      id: string;
      variant_id: string;
      warehouse_id: string;
      order_id: string | null;
      quantity: number;
    }>;

    const affectedOrderIds = new Set<string>();

    for (const res of expired) {
      const qty = Number(res.quantity);
      const locked = await tx.execute(
        sql`SELECT id, available_qty, reserved_qty
            FROM inventory_levels
            WHERE warehouse_id = ${res.warehouse_id} AND variant_id = ${res.variant_id}
            FOR UPDATE`
      );

      const row = locked.rows[0] as
        | { id: string; available_qty: number; reserved_qty: number }
        | undefined;

      if (row) {
        const [varInfo] = await tx
          .select({
            variantPreorder: productVariants.isPreorder,
            productPreorder: products.isPreorder,
          })
          .from(productVariants)
          .innerJoin(products, eq(productVariants.productId, products.id))
          .where(eq(productVariants.id, res.variant_id))
          .limit(1);
        const isPreorder = Boolean(
          varInfo?.variantPreorder || varInfo?.productPreorder
        );

        await tx
          .update(inventoryLevels)
          .set({
            availableQty: isPreorder
              ? Number(row.available_qty)
              : Number(row.available_qty) + qty,
            reservedQty: Math.max(0, Number(row.reserved_qty) - qty),
            updatedAt: now,
          })
          .where(eq(inventoryLevels.id, row.id));
      }

      await tx
        .update(stockReservations)
        .set({ status: "expired", updatedAt: now })
        .where(eq(stockReservations.id, res.id));

      if (res.order_id) {
        affectedOrderIds.add(res.order_id);
      }
    }

    // 2. Cancel linked pending_delivery_fee / pending orders & refund spent wallet credit/coins
    let cancelledOrdersCount = 0;
    if (affectedOrderIds.size > 0) {
      const orderIds = Array.from(affectedOrderIds);
      const pendingOrders = await tx
        .select()
        .from(orders)
        .where(
          and(
            inArray(orders.id, orderIds),
            inArray(orders.orderStatus, ["pending_delivery_fee", "pending"])
          )
        );

      for (const ord of pendingOrders) {
        await tx
          .update(orders)
          .set({ orderStatus: "cancelled", updatedAt: now })
          .where(eq(orders.id, ord.id));

        const creditUsed = Number.parseFloat(ord.walletCreditUsed);
        if (creditUsed > 0) {
          await mutateWalletInTx(tx, {
            phone: ord.customerPhone,
            customerId: ord.customerId,
            currencyType: "credit",
            deltaAmount: creditUsed,
            reasonType: "refund_credit",
            referenceId: ord.id,
            note: `Store credit refunded on expired unpaid order ${ord.orderNumber}`,
            actorType: "system",
            actorId: "cron",
          });
        }

        if (ord.coinsRedeemed > 0) {
          await mutateWalletInTx(tx, {
            phone: ord.customerPhone,
            customerId: ord.customerId,
            currencyType: "coin",
            deltaAmount: ord.coinsRedeemed,
            reasonType: "refund_credit",
            referenceId: ord.id,
            note: `Loyalty coins refunded on expired unpaid order ${ord.orderNumber}`,
            actorType: "system",
            actorId: "cron",
          });
        }

        await writeAuditLog(tx, {
          actorType: "system",
          actorId: "cron",
          action: "ORDER_AUTO_CANCELLED_EXPIRED_RESERVATION",
          entityType: "order",
          entityId: ord.id,
          beforeJson: { orderStatus: ord.orderStatus },
          afterJson: {
            orderStatus: "cancelled",
            refundedCredit: creditUsed,
            refundedCoins: ord.coinsRedeemed,
          },
        });
        cancelledOrdersCount++;
      }
    }

    // 3. Purge stale 30-day guest carts and wishlists
    const purgedCarts = await tx
      .delete(carts)
      .where(and(isNull(carts.customerId), lte(carts.updatedAt, staleGuestCutoff)))
      .returning({ id: carts.id });

    const purgedWishlists = await tx
      .delete(wishlists)
      .where(
        and(isNull(wishlists.customerId), lte(wishlists.updatedAt, staleGuestCutoff))
      )
      .returning({ id: wishlists.id });

    return {
      expiredReservationsCount: expired.length,
      cancelledOrdersCount,
      purgedGuestCartsCount: purgedCarts.length,
      purgedGuestWishlistsCount: purgedWishlists.length,
      ranAt: now.toISOString(),
    };
  });
}
