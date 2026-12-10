import "dotenv/config";
import { eq } from "drizzle-orm";
import { pool, withTransaction } from "./index";
import {
  adSpendLogs,
  analyticsEvents,
  products,
  productVariants,
} from "./schema";

/** Deterministic pseudo-random helper so data looks organic & realistic */
function seededRand(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

async function seedSixMonths() {
  console.log("Seeding 6-month (180-day) historical demo analytics & ad spend...");

  await withTransaction(async (tx) => {
    const allVariants = await tx
      .select({ variant: productVariants, product: products })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id));

    if (allVariants.length === 0) {
      throw new Error("No products/variants found. Run `pnpm tsx src/db/seed-demo.ts` first.");
    }

    const now = new Date();
    const TOTAL_DAYS = 180;
    const channels = ["facebook", "google", "instagram", "direct"] as const;

    const eventsBatch: Array<typeof analyticsEvents.$inferInsert> = [];
    const adSpendBatch: Array<typeof adSpendLogs.$inferInsert> = [];

    for (let daysAgo = TOTAL_DAYS - 1; daysAgo >= 0; daysAgo--) {
      const dayDate = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
      const dateStr = dayDate.toISOString().slice(0, 10);
      const progress = (TOTAL_DAYS - daysAgo) / TOTAL_DAYS; // 0.0 -> 1.0 growth factor
      const dayOfWeek = dayDate.getUTCDay();
      const weekendBoost = dayOfWeek === 5 || dayOfWeek === 6 ? 1.28 : 1.0;
      const r1 = seededRand(daysAgo * 7 + 1);
      const r2 = seededRand(daysAgo * 13 + 3);

      // 1. Daily Funnel Events (scales organically from ~4 views/day 6mo ago to ~18 views/day now)
      const impressionsCount = Math.round((5 + progress * 18 + r1 * 6) * weekendBoost);
      const viewsCount = Math.max(2, Math.round(impressionsCount * (0.58 + r2 * 0.14)));
      const wishlistsCount = Math.max(1, Math.round(viewsCount * (0.28 + r1 * 0.1)));
      const cartsCount = Math.max(1, Math.round(viewsCount * (0.22 + r2 * 0.1)));
      const checkoutsCount = Math.max(0, Math.round(cartsCount * (0.52 + r1 * 0.15)));
      const purchasesCount = Math.max(0, Math.round(checkoutsCount * (0.55 + r2 * 0.2)));

      for (let i = 0; i < impressionsCount; i++) {
        const sid = `hist-${dateStr}-s${i}`;
        const picked = allVariants[(daysAgo + i) % allVariants.length]!;
        const utm = channels[(daysAgo + i) % channels.length]!;
        const ts = new Date(
          dayDate.getTime() - Math.floor(seededRand(daysAgo * 100 + i) * 10) * 3600 * 1000
        );

        eventsBatch.push({
          eventType: "product_impression",
          productId: picked.product.id,
          variantId: picked.variant.id,
          sessionId: sid,
          customerId: null,
          utmSource: utm,
          createdAt: ts,
        });
        if (i < viewsCount) {
          eventsBatch.push({
            eventType: "product_view",
            productId: picked.product.id,
            variantId: picked.variant.id,
            sessionId: sid,
            customerId: null,
            utmSource: utm,
            createdAt: new Date(ts.getTime() + 20_000),
          });
        }
        if (i < wishlistsCount) {
          eventsBatch.push({
            eventType: "wishlist_add",
            productId: picked.product.id,
            variantId: picked.variant.id,
            sessionId: sid,
            customerId: null,
            utmSource: utm,
            createdAt: new Date(ts.getTime() + 45_000),
          });
        }
        if (i < cartsCount) {
          eventsBatch.push({
            eventType: "cart_add",
            productId: picked.product.id,
            variantId: picked.variant.id,
            sessionId: sid,
            customerId: null,
            utmSource: utm,
            createdAt: new Date(ts.getTime() + 75_000),
          });
        }
        if (i < checkoutsCount) {
          eventsBatch.push({
            eventType: "checkout_start",
            productId: picked.product.id,
            variantId: picked.variant.id,
            sessionId: sid,
            customerId: null,
            utmSource: utm,
            createdAt: new Date(ts.getTime() + 120_000),
          });
        }
        if (i < purchasesCount) {
          eventsBatch.push({
            eventType: "purchase",
            productId: picked.product.id,
            variantId: picked.variant.id,
            sessionId: sid,
            customerId: null,
            utmSource: utm,
            createdAt: new Date(ts.getTime() + 240_000),
          });
        }
      }

      // 2. Daily Ad Spend (Facebook & Google — scales gently with growth)
      const fbSpend = Math.round((320 + progress * 480 + r1 * 120) * weekendBoost);
      const ggSpend = Math.round((180 + progress * 260 + r2 * 90) * weekendBoost);
      adSpendBatch.push(
        {
          spendDate: dateStr,
          channel: "facebook",
          campaignName: daysAgo < 45 ? "Winter Scaling CBO" : "Evergreen Retargeting",
          amount: fbSpend.toFixed(2),
          notes: "Historical daily Meta spend",
        },
        {
          spendDate: dateStr,
          channel: "google",
          campaignName: "Brand & Shopping Search",
          amount: ggSpend.toFixed(2),
          notes: "Historical daily Google Ads spend",
        }
      );

    }

    // Batch insert funnel events in chunks of 500
    for (let i = 0; i < eventsBatch.length; i += 500) {
      await tx.insert(analyticsEvents).values(eventsBatch.slice(i, i + 500));
    }

    // Batch insert ad spend logs in chunks of 200
    for (let i = 0; i < adSpendBatch.length; i += 200) {
      await tx.insert(adSpendLogs).values(adSpendBatch.slice(i, i + 200));
    }

    console.log(
      `  + Seeded ${eventsBatch.length} funnel events and ${adSpendBatch.length} ad spend logs across the last 180 days.`
    );
  });

  console.log("6-month historical demo seed complete!");
}

seedSixMonths()
  .catch((err) => {
    console.error("6-month seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
