import { eq } from "drizzle-orm";
import { type NextRequest } from "next/server";
import { z } from "zod";
import { withTransaction } from "@/db";
import { orders } from "@/db/schema";
import { requireAdminApi } from "@/lib/admin-auth";
import { getClientIp } from "@/lib/api-auth";
import { AppError, handleApiError, ok } from "@/lib/api-response";
import { writeAuditLog } from "@/lib/audit";
import { updateAdminOrder } from "@/modules/orders/orders.service";

const orderQuickPatchSchema = z.object({
  orderStatus: z
    .enum([
      "pending_delivery_fee",
      "pending",
      "confirmed",
      "packed",
      "shipped",
      "delivered",
      "pending_restock_inspection",
      "returned",
      "exchanged",
      "cancelled",
    ])
    .optional(),
  paymentStatus: z
    .enum(["unpaid", "pending_delivery_fee", "paid", "partially_refunded", "refunded"])
    .optional(),
  internalNotes: z.string().max(1000).nullable().optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminApi(req, {
      resource: "orders",
      action: "update",
    });
    const { id } = await params;
    const input = orderQuickPatchSchema.parse(await req.json());
    const ipAddress = getClientIp(req) ?? undefined;

    let updated: typeof orders.$inferSelect | null = null;

    if (input.orderStatus !== undefined || input.paymentStatus !== undefined) {
      updated = await updateAdminOrder(
        id,
        {
          orderStatus: input.orderStatus,
          paymentStatus: input.paymentStatus,
        },
        {
          staffUserId: admin.user.id,
          ipAddress,
        }
      );
    }

    if (input.internalNotes !== undefined) {
      updated = await withTransaction(async (tx) => {
        const [before] = await tx
          .select()
          .from(orders)
          .where(eq(orders.id, id))
          .limit(1);
        if (!before) throw new AppError("Order not found", 404, "NOT_FOUND");

        const [after] = await tx
          .update(orders)
          .set({
            internalNotes: input.internalNotes?.trim() || null,
            updatedAt: new Date(),
          })
          .where(eq(orders.id, id))
          .returning();

        await writeAuditLog(tx, {
          actorType: "staff",
          actorId: admin.user.id,
          action: "ORDER_NOTE_UPDATED",
          entityType: "order",
          entityId: id,
          beforeJson: { internalNotes: before.internalNotes },
          afterJson: { internalNotes: after!.internalNotes },
          ipAddress: ipAddress ?? null,
        });

        return after!;
      });
    }

    if (!updated) {
      throw new AppError("No fields provided to update", 400, "EMPTY_PATCH");
    }

    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
