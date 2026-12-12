import "dotenv/config";
import { eq } from "drizzle-orm";
import { pool, withTransaction } from "./index";
import {
  brands,
  categories,
  inventoryLevels,
  productOptions,
  products,
  productSpecs,
  productVariants,
  warehouses,
} from "./schema";

interface CatalogItemDef {
  slug: string;
  title: string;
  categorySlug: string;
  categoryName: string;
  descriptionHtml: string;
  basePrice: string;
  compareAtPrice?: string;
  costPrice: string;
  isPreorder?: boolean;
  isFeatured?: boolean;
  image: string;
  colors: Array<{ name: string; skuCode: string; priceOffset?: number }>;
  sizes: string[];
  stockPerVariant: number;
  lowStockThreshold: number;
  weightGrams: number;
  specs: Array<{ key: string; value: string }>;
}

const CATALOG_ITEMS: CatalogItemDef[] = [
  {
    slug: "silk-midi-dress",
    title: "Silk Midi Dress",
    categorySlug: "dresses",
    categoryName: "Dresses",
    descriptionHtml:
      "<p>Cut on the bias from lustrous mulberry silk with a fluid A-line drape and concealed side zip.</p>",
    basePrice: "4850.00",
    compareAtPrice: "5400.00",
    costPrice: "2600.00",
    isFeatured: true,
    image: "/images/catalog/silk-midi-dress.webp",
    colors: [
      { name: "Emerald", skuCode: "EMR" },
      { name: "Espresso", skuCode: "ESP" },
    ],
    sizes: ["S", "M", "L"],
    stockPerVariant: 8,
    lowStockThreshold: 3,
    weightGrams: 320,
    specs: [
      { key: "Fabric", value: "100% Mulberry Silk (19 Momme)" },
      { key: "Fit", value: "Bias-cut relaxed silhouette" },
      { key: "Length", value: "Midi — 46 in (Size M)" },
      { key: "Care", value: "Dry clean or cold hand wash" },
    ],
  },
  {
    slug: "linen-wrap-dress",
    title: "Linen Wrap Dress",
    categorySlug: "dresses",
    categoryName: "Dresses",
    descriptionHtml:
      "<p>Breathable European flax linen wrap dress with an adjustable waist tie and softly gathered cuffs.</p>",
    basePrice: "3200.00",
    costPrice: "1650.00",
    isFeatured: true,
    image: "/images/catalog/linen-wrap-dress.webp",
    colors: [
      { name: "Sand", skuCode: "SND" },
      { name: "Ivory", skuCode: "IVR" },
    ],
    sizes: ["S", "M", "L"],
    stockPerVariant: 10,
    lowStockThreshold: 3,
    weightGrams: 380,
    specs: [
      { key: "Fabric", value: "100% European Flax Linen" },
      { key: "Fit", value: "Adjustable wrap waist" },
      { key: "Length", value: "Midi — 45 in (Size M)" },
      { key: "Care", value: "Machine wash cold, line dry" },
    ],
  },
  {
    slug: "satin-slip-dress",
    title: "Satin Slip Dress",
    categorySlug: "dresses",
    categoryName: "Dresses",
    descriptionHtml:
      "<p>Minimalist cowl-neck slip dress crafted in matte-sheen Japanese cupro satin with delicate rouleau straps.</p>",
    basePrice: "3650.00",
    compareAtPrice: "4100.00",
    costPrice: "1900.00",
    isFeatured: true,
    image: "/images/catalog/satin-slip-dress.webp",
    colors: [
      { name: "Champagne", skuCode: "CHM" },
      { name: "Black", skuCode: "BLK" },
    ],
    sizes: ["S", "M", "L"],
    stockPerVariant: 6,
    lowStockThreshold: 3,
    weightGrams: 260,
    specs: [
      { key: "Fabric", value: "100% Cupro Satin" },
      { key: "Fit", value: "Skimming bias drape" },
      { key: "Care", value: "Gentle cold hand wash" },
    ],
  },
  {
    slug: "organza-evening-gown",
    title: "Organza Evening Gown",
    categorySlug: "dresses",
    categoryName: "Dresses",
    descriptionHtml:
      "<p>Floor-sweeping layered silk organza gown with structured bodice and sheer balloon sleeves. Made to order.</p>",
    basePrice: "7800.00",
    costPrice: "4200.00",
    isPreorder: true,
    isFeatured: true,
    image: "/images/catalog/organza-evening-gown.webp",
    colors: [
      { name: "Charcoal", skuCode: "CHR" },
      { name: "Burgundy", skuCode: "BRG" },
    ],
    sizes: ["S", "M", "L"],
    stockPerVariant: 2,
    lowStockThreshold: 2,
    weightGrams: 540,
    specs: [
      { key: "Fabric", value: "100% Silk Organza with Cotton Voile Lining" },
      { key: "Dispatch", value: "Preorder — Ships in 7 days" },
      { key: "Care", value: "Dry clean only" },
    ],
  },
  {
    slug: "cashmere-relaxed-cardigan",
    title: "Cashmere Relaxed Cardigan",
    categorySlug: "knitwear",
    categoryName: "Knitwear",
    descriptionHtml:
      "<p>Featherlight Grade-A Mongolian cashmere cardigan finished with natural horn buttons and ribbed cuffs.</p>",
    basePrice: "4400.00",
    costPrice: "2400.00",
    isFeatured: true,
    image: "/images/catalog/cashmere-relaxed-cardigan.webp",
    colors: [
      { name: "Terracotta", skuCode: "TER" },
      { name: "Cream", skuCode: "CRM" },
    ],
    sizes: ["S", "M", "L"],
    stockPerVariant: 7,
    lowStockThreshold: 3,
    weightGrams: 340,
    specs: [
      { key: "Fabric", value: "100% Mongolian Cashmere (12GG)" },
      { key: "Fit", value: "Relaxed dropped shoulder" },
      { key: "Care", value: "Hand wash cold, dry flat" },
    ],
  },
  {
    slug: "ribbed-merino-turtleneck",
    title: "Ribbed Merino Turtleneck",
    categorySlug: "knitwear",
    categoryName: "Knitwear",
    descriptionHtml:
      "<p>Fine-ribbed extra-virgin merino wool turtleneck designed for effortless layering under tailoring.</p>",
    basePrice: "2650.00",
    costPrice: "1350.00",
    isFeatured: false,
    image: "/images/catalog/ribbed-merino-turtleneck.webp",
    colors: [
      { name: "Sage", skuCode: "SAG" },
      { name: "Black", skuCode: "BLK" },
    ],
    sizes: ["S", "M", "L"],
    stockPerVariant: 12,
    lowStockThreshold: 4,
    weightGrams: 290,
    specs: [
      { key: "Fabric", value: "100% Extra-Fine Merino Wool" },
      { key: "Fit", value: "Slim second-skin rib" },
      { key: "Care", value: "Wool cycle or hand wash cold" },
    ],
  },
  {
    slug: "fine-knit-collared-polo",
    title: "Fine-Knit Collared Polo",
    categorySlug: "knitwear",
    categoryName: "Knitwear",
    descriptionHtml:
      "<p>Open-placket fine-gauge knit polo in combed cotton-silk blend with a clean, structured collar.</p>",
    basePrice: "2450.00",
    compareAtPrice: "2800.00",
    costPrice: "1200.00",
    isFeatured: true,
    image: "/images/catalog/fine-knit-collared-polo.webp",
    colors: [
      { name: "Espresso", skuCode: "ESP" },
      { name: "Ivory", skuCode: "IVR" },
    ],
    sizes: ["S", "M", "L"],
    stockPerVariant: 9,
    lowStockThreshold: 3,
    weightGrams: 270,
    specs: [
      { key: "Fabric", value: "85% Combed Cotton, 15% Mulberry Silk" },
      { key: "Fit", value: "Regular tailored knit" },
      { key: "Care", value: "Machine wash cold in mesh bag" },
    ],
  },
  {
    slug: "tailored-wool-trench-coat",
    title: "Tailored Wool Trench Coat",
    categorySlug: "outerwear",
    categoryName: "Outerwear",
    descriptionHtml:
      "<p>Double-breasted atelier trench coat cut from double-faced brushed wool with storm flaps and belted waist.</p>",
    basePrice: "6900.00",
    costPrice: "3800.00",
    isFeatured: true,
    image:
      "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=80",
    colors: [
      { name: "Sand", skuCode: "SND" },
      { name: "Charcoal", skuCode: "CHR" },
    ],
    sizes: ["S", "M", "L"],
    stockPerVariant: 4,
    lowStockThreshold: 2,
    weightGrams: 950,
    specs: [
      { key: "Fabric", value: "90% Virgin Wool, 10% Cashmere" },
      { key: "Lining", value: "100% Bemberg Cupro" },
      { key: "Care", value: "Specialist dry clean only" },
    ],
  },
  {
    slug: "cropped-atelier-blazer",
    title: "Cropped Atelier Blazer",
    categorySlug: "outerwear",
    categoryName: "Outerwear",
    descriptionHtml:
      "<p>Sharp single-breasted cropped blazer with softly padded shoulders and welt pockets.</p>",
    basePrice: "4200.00",
    costPrice: "2250.00",
    isFeatured: false,
    image: "/images/catalog/cropped-atelier-blazer.webp",
    colors: [
      { name: "Charcoal", skuCode: "CHR" },
      { name: "Navy", skuCode: "NVY" },
    ],
    sizes: ["S", "M", "L"],
    stockPerVariant: 6,
    lowStockThreshold: 3,
    weightGrams: 520,
    specs: [
      { key: "Fabric", value: "100% Tropical Weight Wool" },
      { key: "Fit", value: "Boxy cropped tailoring" },
      { key: "Care", value: "Dry clean only" },
    ],
  },
  {
    slug: "cotton-utility-overshirt",
    title: "Cotton Utility Overshirt",
    categorySlug: "outerwear",
    categoryName: "Outerwear",
    descriptionHtml:
      "<p>Heavyweight organic cotton twill overshirt with twin chest pockets and corozo nut buttons.</p>",
    basePrice: "2350.00",
    costPrice: "1180.00",
    isFeatured: false,
    image: "/images/catalog/cotton-utility-overshirt.webp",
    colors: [
      { name: "Olive", skuCode: "OLV" },
      { name: "Beige", skuCode: "BGE" },
    ],
    sizes: ["S", "M", "L"],
    stockPerVariant: 11,
    lowStockThreshold: 4,
    weightGrams: 460,
    specs: [
      { key: "Fabric", value: "100% Organic Cotton Twill (310gsm)" },
      { key: "Fit", value: "Relaxed overshirt" },
      { key: "Care", value: "Machine wash cold" },
    ],
  },
  {
    slug: "crisp-poplin-button-down",
    title: "Crisp Poplin Button-Down",
    categorySlug: "shirts-tops",
    categoryName: "Shirts & Tops",
    descriptionHtml:
      "<p>Architectural oversized shirt in high-twist Italian cotton poplin with mother-of-pearl buttons.</p>",
    basePrice: "2150.00",
    costPrice: "1050.00",
    isFeatured: true,
    image: "/images/catalog/crisp-poplin-button-down.webp",
    colors: [
      { name: "White", skuCode: "WHT" },
      { name: "Cream", skuCode: "CRM" },
    ],
    sizes: ["S", "M", "L"],
    stockPerVariant: 14,
    lowStockThreshold: 4,
    weightGrams: 240,
    specs: [
      { key: "Fabric", value: "100% Compact Cotton Poplin" },
      { key: "Fit", value: "Oversized menswear cut" },
      { key: "Care", value: "Machine wash cold, steam press" },
    ],
  },
  {
    slug: "pleated-wide-leg-trousers",
    title: "Pleated Wide-Leg Trousers",
    categorySlug: "trousers-skirts",
    categoryName: "Trousers & Skirts",
    descriptionHtml:
      "<p>High-waisted double-pleated trousers with a full-length fluid drape and side-seam pockets.</p>",
    basePrice: "2950.00",
    costPrice: "1500.00",
    isFeatured: true,
    image:
      "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=800&q=80",
    colors: [
      { name: "Espresso", skuCode: "ESP" },
      { name: "Sand", skuCode: "SND" },
    ],
    sizes: ["S", "M", "L"],
    stockPerVariant: 9,
    lowStockThreshold: 3,
    weightGrams: 430,
    specs: [
      { key: "Fabric", value: "68% Tencel Lyocell, 32% Linen" },
      { key: "Rise", value: "High-waisted" },
      { key: "Care", value: "Gentle wash or dry clean" },
    ],
  },
  {
    slug: "tiered-linen-maxi-skirt",
    title: "Tiered Linen Maxi Skirt",
    categorySlug: "trousers-skirts",
    categoryName: "Trousers & Skirts",
    descriptionHtml:
      "<p>Voluminous three-tiered maxi skirt in washed Belgian linen with an elasticated back waistband.</p>",
    basePrice: "2750.00",
    costPrice: "1400.00",
    isFeatured: false,
    image: "/images/catalog/tiered-linen-maxi-skirt.webp",
    colors: [
      { name: "Ivory", skuCode: "IVR" },
      { name: "Terracotta", skuCode: "TER" },
    ],
    sizes: ["S", "M", "L"],
    stockPerVariant: 8,
    lowStockThreshold: 3,
    weightGrams: 390,
    specs: [
      { key: "Fabric", value: "100% Washed Belgian Linen" },
      { key: "Length", value: "Maxi — 37 in" },
      { key: "Care", value: "Machine wash cold" },
    ],
  },
  {
    slug: "structured-denim-midi-skirt",
    title: "Structured Denim Midi Skirt",
    categorySlug: "trousers-skirts",
    categoryName: "Trousers & Skirts",
    descriptionHtml:
      "<p>A-line raw selvedge denim midi skirt with contrast ecru topstitching and front walking vent.</p>",
    basePrice: "2850.00",
    compareAtPrice: "3250.00",
    costPrice: "1450.00",
    isFeatured: false,
    image: "/images/catalog/structured-denim-midi-skirt.webp",
    colors: [
      { name: "Navy", skuCode: "NVY" },
      { name: "Black", skuCode: "BLK" },
    ],
    sizes: ["S", "M", "L"],
    stockPerVariant: 7,
    lowStockThreshold: 3,
    weightGrams: 510,
    specs: [
      { key: "Fabric", value: "100% Organic Cotton Denim (12oz)" },
      { key: "Fit", value: "High-rise A-line" },
      { key: "Care", value: "Wash inside out, cold" },
    ],
  },
  {
    slug: "belted-linen-jumpsuit",
    title: "Belted Linen Jumpsuit",
    categorySlug: "dresses",
    categoryName: "Dresses",
    descriptionHtml:
      "<p>Sleeveless utility-inspired wide-leg jumpsuit in stonewashed linen with D-ring self-belt.</p>",
    basePrice: "3950.00",
    costPrice: "2050.00",
    isPreorder: true,
    isFeatured: true,
    image:
      "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80",
    colors: [
      { name: "Beige", skuCode: "BGE" },
      { name: "Olive", skuCode: "OLV" },
    ],
    sizes: ["S", "M", "L"],
    stockPerVariant: 3,
    lowStockThreshold: 2,
    weightGrams: 480,
    specs: [
      { key: "Fabric", value: "100% Stonewashed Linen" },
      { key: "Dispatch", value: "Preorder — Ships in 5 days" },
      { key: "Care", value: "Machine wash cold" },
    ],
  },
];

async function seedCatalog() {
  console.log("Seeding 15 clothing items and categories...");

  await withTransaction(async (tx) => {
    const [wh] = await tx
      .select()
      .from(warehouses)
      .where(eq(warehouses.isDefault, true))
      .limit(1);
    if (!wh) {
      throw new Error("Default warehouse missing. Run `pnpm db:seed` first.");
    }

    const [defaultBrand] = await tx.select().from(brands).limit(1);

    const categoryMap = new Map<string, string>();
    const existingCats = await tx.select().from(categories);
    for (const c of existingCats) {
      categoryMap.set(c.slug, c.id);
    }

    let sortOrder = existingCats.length;
    for (const item of CATALOG_ITEMS) {
      if (!categoryMap.has(item.categorySlug)) {
        sortOrder += 1;
        const [createdCat] = await tx
          .insert(categories)
          .values({
            name: item.categoryName,
            slug: item.categorySlug,
            imageUrl: item.image,
            sortOrder,
            isActive: true,
          })
          .returning();
        categoryMap.set(item.categorySlug, createdCat!.id);
        console.log(`  + Created category: ${item.categoryName}`);
      }
    }

    let createdCount = 0;
    for (const item of CATALOG_ITEMS) {
      const [existingProd] = await tx
        .select({ id: products.id })
        .from(products)
        .where(eq(products.slug, item.slug))
        .limit(1);

      if (existingProd) {
        console.log(`  = Product ${item.slug} already exists, skipping`);
        continue;
      }

      const [prod] = await tx
        .insert(products)
        .values({
          categoryId: categoryMap.get(item.categorySlug)!,
          brandId: defaultBrand?.id ?? null,
          title: item.title,
          slug: item.slug,
          descriptionHtml: item.descriptionHtml,
          basePrice: item.basePrice,
          compareAtPrice: item.compareAtPrice ?? null,
          costPrice: item.costPrice,
          isPreorder: Boolean(item.isPreorder),
          isActive: true,
          isFeatured: Boolean(item.isFeatured),
          ogImageUrl: item.image,
        })
        .returning();

      await tx.insert(productOptions).values([
        {
          productId: prod!.id,
          name: "Color",
          valuesJson: item.colors.map((c) => c.name),
          sortOrder: 0,
        },
        {
          productId: prod!.id,
          name: "Size",
          valuesJson: item.sizes,
          sortOrder: 1,
        },
      ]);

      await tx.insert(productSpecs).values(
        item.specs.map((s, idx) => ({
          productId: prod!.id,
          specKey: s.key,
          specValue: s.value,
          sortOrder: idx,
        }))
      );

      for (const color of item.colors) {
        for (const size of item.sizes) {
          const sku = `SRN-${item.slug
            .split("-")
            .map((p) => p[0])
            .join("")
            .toUpperCase()}-${color.skuCode}-${size}`;
          const [variant] = await tx
            .insert(productVariants)
            .values({
              productId: prod!.id,
              sku,
              optionValuesJson: { Color: color.name, Size: size },
              price: item.basePrice,
              compareAtPrice: item.compareAtPrice ?? null,
              costPrice: item.costPrice,
              weightGrams: item.weightGrams,
              imageUrl: item.image,
              isPreorder: Boolean(item.isPreorder),
              isActive: true,
            })
            .returning();

          await tx.insert(inventoryLevels).values({
            warehouseId: wh.id,
            variantId: variant!.id,
            availableQty: item.stockPerVariant,
            reservedQty: 0,
            lowStockThreshold: item.lowStockThreshold,
          });
        }
      }

      createdCount += 1;
      console.log(`  + Seeded product: ${item.title}`);
    }

    console.log(`Catalog seed complete: ${createdCount} new products added.`);
  });
}

seedCatalog()
  .catch((err) => {
    console.error("Catalog seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
