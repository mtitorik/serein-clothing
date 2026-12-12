import "dotenv/config";
import { eq } from "drizzle-orm";
import { pool, withTransaction } from "./index";
import {
  banners,
  brands,
  categories,
  coupons,
  heroSlides,
  inventoryLevels,
  navigationMenus,
  productOptions,
  products,
  productSpecs,
  productVariants,
  staticPages,
  storefrontPopups,
  warehouses,
} from "./schema";

interface ExtraProductDef {
  slug: string;
  title: string;
  categorySlug: string;
  categoryName: string;
  descriptionHtml: string;
  basePrice: string;
  compareAtPrice?: string;
  costPrice: string;
  isFeatured?: boolean;
  image: string;
  colors: Array<{ name: string; skuCode: string }>;
  sizes: string[];
  stockPerVariant: number;
  weightGrams: number;
  specs: Array<{ key: string; value: string }>;
}

const EXTRA_PRODUCTS: ExtraProductDef[] = [
  {
    slug: "supima-crewneck-tee",
    title: "Supima Crewneck Tee",
    categorySlug: "t-shirts",
    categoryName: "T-Shirts",
    descriptionHtml:
      "<p>Everyday essential cut from extra-long-staple Supima cotton jersey with a clean bound neckline.</p>",
    basePrice: "1250.00",
    costPrice: "580.00",
    isFeatured: true,
    image: "/images/catalog/supima-crewneck-tee.webp",
    colors: [
      { name: "Ivory", skuCode: "IVR" },
      { name: "Black", skuCode: "BLK" },
    ],
    sizes: ["S", "M", "L"],
    stockPerVariant: 16,
    weightGrams: 190,
    specs: [
      { key: "Fabric", value: "100% Supima Cotton Jersey (210gsm)" },
      { key: "Fit", value: "Classic relaxed fit" },
      { key: "Care", value: "Machine wash cold" },
    ],
  },
  {
    slug: "boxy-heavyweight-pocket-tee",
    title: "Boxy Heavyweight Pocket Tee",
    categorySlug: "t-shirts",
    categoryName: "T-Shirts",
    descriptionHtml:
      "<p>Architectural boxy-cut t-shirt in garment-washed 280gsm organic cotton with a single chest pocket.</p>",
    basePrice: "1450.00",
    compareAtPrice: "1650.00",
    costPrice: "680.00",
    isFeatured: true,
    image: "/images/catalog/boxy-heavyweight-pocket-tee.webp",
    colors: [
      { name: "Charcoal", skuCode: "CHR" },
      { name: "Sand", skuCode: "SND" },
    ],
    sizes: ["S", "M", "L"],
    stockPerVariant: 12,
    weightGrams: 260,
    specs: [
      { key: "Fabric", value: "100% Organic Cotton (280gsm)" },
      { key: "Fit", value: "Dropped shoulder boxy fit" },
      { key: "Care", value: "Machine wash cold, tumble low" },
    ],
  },
  {
    slug: "ribbed-fitted-baby-tee",
    title: "Ribbed Fitted Baby Tee",
    categorySlug: "t-shirts",
    categoryName: "T-Shirts",
    descriptionHtml:
      "<p>Fine micro-ribbed cotton-modal baby tee sculpted to pair effortlessly with high-waisted tailoring.</p>",
    basePrice: "1150.00",
    costPrice: "520.00",
    isFeatured: true,
    image: "/images/catalog/ribbed-fitted-baby-tee.webp",
    colors: [
      { name: "Terracotta", skuCode: "TER" },
      { name: "Cream", skuCode: "CRM" },
    ],
    sizes: ["S", "M", "L"],
    stockPerVariant: 14,
    weightGrams: 170,
    specs: [
      { key: "Fabric", value: "95% Combed Cotton, 5% Elastane" },
      { key: "Fit", value: "Slim cropped fit" },
      { key: "Care", value: "Machine wash cold" },
    ],
  },
  {
    slug: "striped-breton-tee",
    title: "Striped Breton Long-Sleeve Tee",
    categorySlug: "t-shirts",
    categoryName: "T-Shirts",
    descriptionHtml:
      "<p>Yarn-dyed horizontal Breton stripe long-sleeve tee in crisp heavyweight cotton jersey.</p>",
    basePrice: "1650.00",
    costPrice: "780.00",
    isFeatured: false,
    image: "/images/catalog/striped-breton-tee.webp",
    colors: [
      { name: "Navy", skuCode: "NVY" },
      { name: "Ivory", skuCode: "IVR" },
    ],
    sizes: ["S", "M", "L"],
    stockPerVariant: 10,
    weightGrams: 250,
    specs: [
      { key: "Fabric", value: "100% Combed Cotton (240gsm)" },
      { key: "Fit", value: "Relaxed straight cut" },
      { key: "Care", value: "Machine wash cold" },
    ],
  },
  {
    slug: "pleated-chiffon-midi-dress",
    title: "Pleated Chiffon Midi Dress",
    categorySlug: "dresses",
    categoryName: "Dresses",
    descriptionHtml:
      "<p>Sunray-pleated silk chiffon midi dress with a cinched waist and fluid movement.</p>",
    basePrice: "4650.00",
    compareAtPrice: "5200.00",
    costPrice: "2450.00",
    isFeatured: true,
    image: "/images/catalog/pleated-chiffon-midi-dress.webp",
    colors: [
      { name: "Rose", skuCode: "ROS" },
      { name: "Espresso", skuCode: "ESP" },
    ],
    sizes: ["S", "M", "L"],
    stockPerVariant: 7,
    weightGrams: 340,
    specs: [
      { key: "Fabric", value: "100% Silk Chiffon with Viscose Lining" },
      { key: "Length", value: "Midi — 46 in" },
      { key: "Care", value: "Dry clean only" },
    ],
  },
  {
    slug: "smocked-cotton-sundress",
    title: "Smocked Cotton Sundress",
    categorySlug: "dresses",
    categoryName: "Dresses",
    descriptionHtml:
      "<p>Breezy organic cotton poplin sundress with a hand-smocked bodice and side-seam pockets.</p>",
    basePrice: "3100.00",
    costPrice: "1550.00",
    isFeatured: false,
    image: "/images/catalog/smocked-cotton-sundress.webp",
    colors: [
      { name: "Sage", skuCode: "SAG" },
      { name: "White", skuCode: "WHT" },
    ],
    sizes: ["S", "M", "L"],
    stockPerVariant: 9,
    weightGrams: 310,
    specs: [
      { key: "Fabric", value: "100% Organic Cotton Poplin" },
      { key: "Fit", value: "Smocked bodice, full skirt" },
      { key: "Care", value: "Machine wash cold" },
    ],
  },
  {
    slug: "cable-knit-wool-vest",
    title: "Cable-Knit Wool Vest",
    categorySlug: "knitwear",
    categoryName: "Knitwear",
    descriptionHtml:
      "<p>Heritage cable-knit sleeveless vest spun from soft Australian merino wool for effortless layering.</p>",
    basePrice: "2850.00",
    costPrice: "1450.00",
    isFeatured: false,
    image:
      "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=800&q=80",
    colors: [
      { name: "Cream", skuCode: "CRM" },
      { name: "Charcoal", skuCode: "CHR" },
    ],
    sizes: ["S", "M", "L"],
    stockPerVariant: 8,
    weightGrams: 310,
    specs: [
      { key: "Fabric", value: "100% Merino Wool" },
      { key: "Fit", value: "Relaxed layering fit" },
      { key: "Care", value: "Hand wash cold, dry flat" },
    ],
  },
  {
    slug: "quilted-linen-liner-jacket",
    title: "Quilted Linen Liner Jacket",
    categorySlug: "outerwear",
    categoryName: "Outerwear",
    descriptionHtml:
      "<p>Lightly padded diamond-quilted linen liner jacket with bound edges and deep patch pockets.</p>",
    basePrice: "4500.00",
    costPrice: "2350.00",
    isFeatured: true,
    image: "/images/catalog/quilted-linen-liner-jacket.webp",
    colors: [
      { name: "Olive", skuCode: "OLV" },
      { name: "Sand", skuCode: "SND" },
    ],
    sizes: ["S", "M", "L"],
    stockPerVariant: 6,
    weightGrams: 540,
    specs: [
      { key: "Fabric", value: "100% Linen Shell, Recycled Cotton Fill" },
      { key: "Fit", value: "Relaxed outerwear cut" },
      { key: "Care", value: "Dry clean or gentle cold wash" },
    ],
  },
  {
    slug: "draped-silk-camisole",
    title: "Draped Silk Camisole",
    categorySlug: "shirts-tops",
    categoryName: "Shirts & Tops",
    descriptionHtml:
      "<p>Bias-cut mulberry silk camisole with delicate adjustable straps and French-seam finish.</p>",
    basePrice: "2250.00",
    costPrice: "1100.00",
    isFeatured: false,
    image: "/images/catalog/draped-silk-camisole.webp",
    colors: [
      { name: "Champagne", skuCode: "CHM" },
      { name: "Black", skuCode: "BLK" },
    ],
    sizes: ["S", "M", "L"],
    stockPerVariant: 11,
    weightGrams: 160,
    specs: [
      { key: "Fabric", value: "100% Mulberry Silk" },
      { key: "Fit", value: "Bias-cut fluid drape" },
      { key: "Care", value: "Hand wash cold" },
    ],
  },
  {
    slug: "tailored-linen-culottes",
    title: "Tailored Linen Culottes",
    categorySlug: "trousers-skirts",
    categoryName: "Trousers & Skirts",
    descriptionHtml:
      "<p>Cropped wide-leg culottes tailored from midweight Belgian linen with crisp front pleats.</p>",
    basePrice: "2650.00",
    costPrice: "1300.00",
    isFeatured: false,
    image: "/images/catalog/tailored-linen-culottes.webp",
    colors: [
      { name: "Sand", skuCode: "SND" },
      { name: "Espresso", skuCode: "ESP" },
    ],
    sizes: ["S", "M", "L"],
    stockPerVariant: 10,
    weightGrams: 370,
    specs: [
      { key: "Fabric", value: "100% Belgian Flax Linen" },
      { key: "Rise", value: "High-waisted" },
      { key: "Care", value: "Machine wash cold" },
    ],
  },
];

async function seedCmsAndMore() {
  console.log("Seeding T-Shirts category, 10 new products, WELCOME10 coupon, and CMS...");

  await withTransaction(async (tx) => {
    const [wh] = await tx
      .select()
      .from(warehouses)
      .where(eq(warehouses.isDefault, true))
      .limit(1);
    if (!wh) throw new Error("Default warehouse missing. Run `pnpm db:seed` first.");

    const [defaultBrand] = await tx.select().from(brands).limit(1);

    // 1. Ensure Categories (including T-Shirts)
    const categoryMap = new Map<string, string>();
    const existingCats = await tx.select().from(categories);
    for (const c of existingCats) {
      categoryMap.set(c.slug, c.id);
    }

    let sortOrder = existingCats.length;
    for (const item of EXTRA_PRODUCTS) {
      if (!categoryMap.has(item.categorySlug)) {
        sortOrder += 1;
        const [created] = await tx
          .insert(categories)
          .values({
            name: item.categoryName,
            slug: item.categorySlug,
            imageUrl: item.image,
            sortOrder,
            isActive: true,
          })
          .returning();
        categoryMap.set(item.categorySlug, created!.id);
        console.log(`  + Created category: ${item.categoryName}`);
      }
    }

    // 2. Seed 10 Extra Products
    for (const item of EXTRA_PRODUCTS) {
      const [exists] = await tx
        .select({ id: products.id })
        .from(products)
        .where(eq(products.slug, item.slug))
        .limit(1);
      if (exists) {
        console.log(`  = Product ${item.slug} already exists`);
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
          isPreorder: false,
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
              isPreorder: false,
              isActive: true,
            })
            .returning();

          await tx.insert(inventoryLevels).values({
            warehouseId: wh.id,
            variantId: variant!.id,
            availableQty: item.stockPerVariant,
            reservedQty: 0,
            lowStockThreshold: 3,
          });
        }
      }
      console.log(`  + Seeded product: ${item.title}`);
    }

    // 3. WELCOME10 Coupon
    const [existingCoupon] = await tx
      .select({ id: coupons.id })
      .from(coupons)
      .where(eq(coupons.code, "WELCOME10"))
      .limit(1);
    if (!existingCoupon) {
      await tx.insert(coupons).values({
        code: "WELCOME10",
        discountType: "percentage",
        discountValue: "10.00",
        minOrderAmount: "1000.00",
        maxDiscountAmount: "1000.00",
        isActive: true,
      });
      console.log("  + Seeded coupon: WELCOME10");
    }

    // 4. Hero Slides
    const existingSlides = await tx.select().from(heroSlides).limit(1);
    if (existingSlides.length === 0) {
      await tx.insert(heroSlides).values([
        {
          title: "The Autumn Silk & Linen Edit",
          subtitle:
            "Bias-cut mulberry silk, washed European flax, and fluid silhouettes tailored for effortless movement.",
          desktopImageUrl: "/images/catalog/hero-atelier-campaign.webp",
          ctaLabel: "Shop Dresses",
          ctaUrl: "/collections/dresses",
          sortOrder: 1,
          isActive: true,
        },
        {
          title: "Everyday Essentials: Supima T-Shirts",
          subtitle:
            "Heavyweight organic jersey and extra-long-staple Supima cotton tees built to layer and last.",
          desktopImageUrl: "/images/catalog/hero-tshirts-campaign.webp",
          ctaLabel: "Shop T-Shirts",
          ctaUrl: "/collections/t-shirts",
          sortOrder: 2,
          isActive: true,
        },
        {
          title: "Tailored Outerwear & Knitwear",
          subtitle:
            "Double-faced virgin wool coats, quilted linen liners, and Grade-A Mongolian cashmere.",
          desktopImageUrl: "/images/catalog/hero-outerwear-campaign.webp",
          ctaLabel: "Explore Outerwear",
          ctaUrl: "/collections/outerwear",
          sortOrder: 3,
          isActive: true,
        },
      ]);
      console.log("  + Seeded 3 hero slides");
    }

    // 5. Banners
    const existingBanners = await tx.select().from(banners).limit(1);
    if (existingBanners.length === 0) {
      await tx.insert(banners).values([
        {
          slotKey: "home_spotlight",
          title: "Natural Fibers, Considered Craft — European Flax & Mulberry Silk",
          imageUrl: "/images/catalog/linen-wrap-dress.webp",
          targetUrl: "/collections/dresses",
          isActive: true,
        },
        {
          slotKey: "home_promo",
          title: "Complimentary Inside Dhaka Delivery Over ৳2,500",
          imageUrl: "/images/catalog/cashmere-relaxed-cardigan.webp",
          targetUrl: "/collections/all",
          isActive: true,
        },
      ]);
      console.log("  + Seeded 2 CMS banners");
    }

    // 6. Storefront Popup (with WELCOME10)
    const existingPopups = await tx.select().from(storefrontPopups).limit(1);
    if (existingPopups.length === 0) {
      await tx.insert(storefrontPopups).values({
        title: "Enjoy 10% Off Your First Atelier Order",
        subtitle:
          "Use code WELCOME10 at checkout on orders over ৳1,000 — valid across Dresses, T-Shirts, and Knitwear.",
        imageUrl: "/images/catalog/pleated-chiffon-midi-dress.webp",
        ctaLabel: "Shop New Arrivals",
        ctaUrl: "/collections/all",
        couponCode: "WELCOME10",
        triggerType: "delay",
        triggerValue: 4,
        frequency: "once_per_session",
        targetPage: "all",
        isActive: true,
      });
      console.log("  + Seeded storefront popup (WELCOME10)");
    }

    // 7. Navigation Menus
    const existingMenus = await tx.select().from(navigationMenus).limit(1);
    if (existingMenus.length === 0) {
      await tx.insert(navigationMenus).values([
        { location: "header", label: "Dresses", urlOrPath: "/collections/dresses", sortOrder: 1, isActive: true },
        { location: "header", label: "T-Shirts", urlOrPath: "/collections/t-shirts", sortOrder: 2, isActive: true },
        { location: "header", label: "Knitwear", urlOrPath: "/collections/knitwear", sortOrder: 3, isActive: true },
        { location: "header", label: "Outerwear", urlOrPath: "/collections/outerwear", sortOrder: 4, isActive: true },
        { location: "footer", label: "Return & Exchange Policy", urlOrPath: "/pages/return-policy", sortOrder: 1, isActive: true },
        { location: "footer", label: "Size Guide", urlOrPath: "/pages/size-guide", sortOrder: 2, isActive: true },
        { location: "footer", label: "Shipping & Delivery", urlOrPath: "/pages/shipping", sortOrder: 3, isActive: true },
        { location: "footer", label: "About Serein", urlOrPath: "/pages/about", sortOrder: 4, isActive: true },
      ]);
      console.log("  + Seeded header & footer navigation menus");
    }

    // 8. Static Policy Pages
    const pages = [
      {
        slug: "return-policy",
        title: "7-Day Return & Size Exchange Policy",
        contentHtml:
          "<p>We accept returns and size exchanges within 7 days of delivery. Items must be unworn, unwashed, and have all original tags attached. Submit your request directly from Track Order with photo or video proof.</p>",
      },
      {
        slug: "size-guide",
        title: "Atelier Size Guide",
        contentHtml:
          "<p>Our silhouettes are cut to true atelier measurements. Size S fits Bust 34–35 in / Waist 27–28 in, Size M fits Bust 36–37 in / Waist 29–30 in, and Size L fits Bust 38–40 in / Waist 31–33 in.</p>",
      },
      {
        slug: "shipping",
        title: "Shipping & Delivery",
        contentHtml:
          "<p>Inside Dhaka deliveries arrive within 24–48 hours (৳70, free over ৳2,500). Outside Dhaka deliveries arrive within 3–5 business days (৳140, free over ৳4,000).</p>",
      },
      {
        slug: "about",
        title: "About Serein Clothing",
        contentHtml:
          "<p>Serein Clothing is a contemporary atelier dedicated to natural fibers, considered tailoring, and enduring silhouettes crafted in mulberry silk, European flax linen, and Supima cotton.</p>",
      },
    ];
    for (const pg of pages) {
      const [exists] = await tx
        .select({ id: staticPages.id })
        .from(staticPages)
        .where(eq(staticPages.slug, pg.slug))
        .limit(1);
      if (!exists) {
        await tx.insert(staticPages).values({
          ...pg,
          seoTitle: pg.title,
          isPublished: true,
        });
      }
    }
    console.log("  + Seeded static policy pages");
  });
}

seedCmsAndMore()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
