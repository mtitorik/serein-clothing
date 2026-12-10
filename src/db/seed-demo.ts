import "dotenv/config";
import { eq } from "drizzle-orm";
import { db, pool, withTransaction } from "./index";
import {
  adSpendLogs,
  analyticsEvents,
  banners,
  brands,
  categories,
  heroSlides,
  inventoryLevels,
  navigationMenus,
  productOptions,
  products,
  productSpecs,
  productVariants,
  staticPages,
  warehouses,
} from "./schema";
import { writeAuditLog } from "../lib/audit";

async function seedDemo() {
  console.log("Seeding rich demo dataset into local PostgreSQL...");

  await withTransaction(async (tx) => {
    const [wh] = await tx
      .select()
      .from(warehouses)
      .where(eq(warehouses.isDefault, true))
      .limit(1);
    if (!wh) throw new Error("Default warehouse missing. Run `pnpm db:seed` first.");

    // 1. Categories & Brands
    const catDefs = [
      { name: "Audio & Tech", slug: "audio-tech" },
      { name: "Apparel", slug: "apparel" },
      { name: "Accessories", slug: "accessories" },
    ];
    const catMap = new Map<string, string>();
    for (const c of catDefs) {
      const [existing] = await tx
        .select()
        .from(categories)
        .where(eq(categories.slug, c.slug))
        .limit(1);
      if (existing) {
        catMap.set(c.slug, existing.id);
      } else {
        const [created] = await tx
          .insert(categories)
          .values({ name: c.name, slug: c.slug, isActive: true })
          .returning();
        catMap.set(c.slug, created!.id);
      }
    }

    const brandDefs = [
      { name: "Sonix Studio", slug: "sonix-studio" },
      { name: "Nordic Loom", slug: "nordic-loom" },
    ];
    const brandMap = new Map<string, string>();
    for (const b of brandDefs) {
      const [existing] = await tx
        .select()
        .from(brands)
        .where(eq(brands.slug, b.slug))
        .limit(1);
      if (existing) {
        brandMap.set(b.slug, existing.id);
      } else {
        const [created] = await tx
          .insert(brands)
          .values({ name: b.name, slug: b.slug, isActive: true })
          .returning();
        brandMap.set(b.slug, created!.id);
      }
    }

    // 2. Products & Variants
    async function ensureProduct(def: {
      slug: string;
      title: string;
      catSlug: string;
      brandSlug: string;
      basePrice: string;
      costPrice: string;
      image: string;
      sku: string;
      optionValues: Record<string, string>;
      stock: number;
      lowThreshold: number;
    }) {
      let [prod] = await tx
        .select()
        .from(products)
        .where(eq(products.slug, def.slug))
        .limit(1);

      if (!prod) {
        const [created] = await tx
          .insert(products)
          .values({
            categoryId: catMap.get(def.catSlug)!,
            brandId: brandMap.get(def.brandSlug)!,
            title: def.title,
            slug: def.slug,
            descriptionHtml: `<p>${def.title} — crafted for everyday performance.</p>`,
            basePrice: def.basePrice,
            costPrice: def.costPrice,
            ogImageUrl: def.image,
            isActive: true,
            isFeatured: true,
          })
          .returning();
        prod = created!;

        await tx.insert(productOptions).values({
          productId: prod.id,
          name: Object.keys(def.optionValues)[0] ?? "Edition",
          valuesJson: [Object.values(def.optionValues)[0] ?? "Standard"],
        });
        await tx.insert(productSpecs).values([
          { productId: prod.id, specKey: "Warranty", specValue: "12 Months Official" },
          { productId: prod.id, specKey: "Dispatch", specValue: "Same-Day Inside Dhaka" },
        ]);
      }

      let [variant] = await tx
        .select()
        .from(productVariants)
        .where(eq(productVariants.sku, def.sku))
        .limit(1);

      if (!variant) {
        const [createdVar] = await tx
          .insert(productVariants)
          .values({
            productId: prod.id,
            sku: def.sku,
            optionValuesJson: def.optionValues,
            price: def.basePrice,
            costPrice: def.costPrice,
            weightGrams: 350,
            imageUrl: def.image,
            isActive: true,
          })
          .returning();
        variant = createdVar!;

        await tx.insert(inventoryLevels).values({
          warehouseId: wh!.id,
          variantId: variant.id,
          availableQty: def.stock,
          reservedQty: 0,
          lowStockThreshold: def.lowThreshold,
        });
      }

      return { product: prod, variant };
    }

    const pHeadphone = await ensureProduct({
      slug: "studio-anc-headphones",
      title: "Studio ANC Wireless Headphones",
      catSlug: "audio-tech",
      brandSlug: "sonix-studio",
      basePrice: "4500.00",
      costPrice: "2800.00",
      image:
        "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=400&q=80",
      sku: "SNX-ANC-BLK",
      optionValues: { Color: "Midnight Black" },
      stock: 18,
      lowThreshold: 5,
    });

    const pOvershirt = await ensureProduct({
      slug: "minimalist-canvas-overshirt",
      title: "Minimalist Canvas Overshirt",
      catSlug: "apparel",
      brandSlug: "nordic-loom",
      basePrice: "1850.00",
      costPrice: "980.00",
      image:
        "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=400&q=80",
      sku: "NLM-OVS-L-SND",
      optionValues: { Color: "Sand Beige", Size: "L" },
      stock: 3, // Low stock! Triggers Priority Queue alert
      lowThreshold: 5,
    });

    const pWatch = await ensureProduct({
      slug: "chronograph-field-watch",
      title: "Chronograph Field Watch",
      catSlug: "accessories",
      brandSlug: "nordic-loom",
      basePrice: "3200.00",
      costPrice: "1900.00",
      image:
        "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=400&q=80",
      sku: "NLM-WTC-SLV",
      optionValues: { Finish: "Brushed Silver" },
      stock: 2, // Low stock!
      lowThreshold: 5,
    });

    // 3. Typed CMS Demo Entries
    const existingMenus = await tx.select().from(navigationMenus).limit(1);
    if (existingMenus.length === 0) {
      await tx.insert(navigationMenus).values([
        { location: "header", label: "Shop All", urlOrPath: "/shop", sortOrder: 1 },
        { location: "header", label: "Audio & Tech", urlOrPath: "/category/audio-tech", sortOrder: 2 },
        { location: "footer", label: "Return Policy", urlOrPath: "/pages/return-policy", sortOrder: 1 },
      ]);
      await tx.insert(heroSlides).values({
        title: "Winter Studio Collection",
        subtitle: "Minimalist gear with same-day Dhaka dispatch.",
        desktopImageUrl:
          "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1200&q=80",
        ctaLabel: "Explore Now",
        ctaUrl: "/shop",
        isActive: true,
      });
      await tx.insert(banners).values({
        slotKey: "home_top_banner",
        title: "Free Shipping Over ৳2,500 Inside Dhaka",
        imageUrl:
          "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=80",
        targetUrl: "/shop",
        isActive: true,
      });
      await tx.insert(staticPages).values({
        slug: "return-policy",
        title: "7-Day Easy Return & Exchange Policy",
        contentHtml: "<p>Returns and exchanges are accepted within 7 days of delivery with photo/video proof.</p>",
        seoTitle: "Return Policy",
        isPublished: true,
      });
    }

    // 4. Analytics Funnel Events & Ad Spend Logs
    const existingEvents = await tx.select().from(analyticsEvents).limit(1);
    if (existingEvents.length === 0) {
      const funnelSeed: Array<typeof analyticsEvents.$inferInsert> = [];
      for (let i = 0; i < 42; i++) {
        const sid = `sess-demo-${i}`;
        const pid =
          i % 3 === 0
            ? pHeadphone.product.id
            : i % 3 === 1
              ? pOvershirt.product.id
              : pWatch.product.id;

        funnelSeed.push({
          eventType: "product_impression",
          productId: pid,
          sessionId: sid,
          customerId: null,
          utmSource: i % 2 === 0 ? "facebook" : "google",
        });
        if (i < 28) {
          funnelSeed.push({
            eventType: "product_view",
            productId: pid,
            sessionId: sid,
            customerId: null,
          });
        }
        if (i < 15) {
          funnelSeed.push({
            eventType: "wishlist_add",
            productId: pid,
            sessionId: sid,
            customerId: null,
          });
        }
        if (i < 12) {
          funnelSeed.push({
            eventType: "cart_add",
            productId: pid,
            sessionId: sid,
            customerId: null,
          });
        }
        if (i < 7) {
          funnelSeed.push({
            eventType: "checkout_start",
            productId: pid,
            sessionId: sid,
            customerId: null,
          });
        }
        if (i < 4) {
          funnelSeed.push({
            eventType: "purchase",
            productId: pid,
            sessionId: sid,
            customerId: null,
          });
        }
      }
      await tx.insert(analyticsEvents).values(funnelSeed);
    }

    const existingSpend = await tx.select().from(adSpendLogs).limit(1);
    if (existingSpend.length === 0) {
      const today = new Date().toISOString().slice(0, 10);
      await tx.insert(adSpendLogs).values([
        {
          spendDate: today,
          channel: "facebook",
          campaignName: "Winter Launch Retargeting",
          amount: "850.00",
          notes: "Meta carousel ads",
        },
        {
          spendDate: today,
          channel: "google",
          campaignName: "Brand Search Exact",
          amount: "420.00",
          notes: "Google Search CPC",
        },
      ]);
    }

    await writeAuditLog(tx, {
      actorType: "system",
      actorId: "seed-demo",
      action: "DEMO_DATASET_SEEDED",
      entityType: "system",
      entityId: "demo",
      afterJson: { ordersSeeded: 0, productsSeeded: 3 },
    });
  });

  console.log("Demo data seeded successfully!");
}

seedDemo()
  .catch((err) => {
    console.error("Demo seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
