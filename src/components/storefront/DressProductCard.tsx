"use client";

import * as React from "react";
import Link from "next/link";
import { Heart, Plus } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import type { ProductListItem, ProductVariant } from "@/types/api-contract";
import { useStorefront } from "./StorefrontProvider";

const COLOR_HEX_MAP: Record<string, string> = {
  ivory: "#FAF9F6",
  cream: "#F3F0EA",
  sand: "#D6CBB9",
  beige: "#D8C9B5",
  espresso: "#2C221E",
  black: "#1C1917",
  charcoal: "#373532",
  terracotta: "#9A4E3A",
  rust: "#9A4E3A",
  sage: "#7D8B74",
  olive: "#5C664C",
  navy: "#1E293B",
  champagne: "#E6D7B9",
  rose: "#C98A82",
  burgundy: "#6B2737",
  white: "#FFFFFF",
};

function resolveSwatchColor(name: string): string {
  const lower = name.toLowerCase();
  for (const [key, hex] of Object.entries(COLOR_HEX_MAP)) {
    if (lower.includes(key)) return hex;
  }
  return "#C8BFB0";
}

function getColorName(v: ProductVariant): string | null {
  return (
    v.optionValues.Color ??
    v.optionValues.Colour ??
    v.optionValues.Shade ??
    null
  );
}

function getSizeName(v: ProductVariant): string | null {
  return v.optionValues.Size ?? null;
}

const impressedIds = new Set<string>();

export function DressProductCard({
  product,
  priority = false,
}: {
  product: ProductListItem;
  priority?: boolean;
}) {
  const {
    currencySymbol,
    addToBag,
    toggleWishlist,
    isWishlisted,
    busyVariantId,
  } = useStorefront();

  const cardRef = React.useRef<HTMLElement | null>(null);
  const primaryImgRef = React.useRef<HTMLImageElement | null>(null);
  const [imgLoaded, setImgLoaded] = React.useState(false);
  const [selectedVariantId, setSelectedVariantId] = React.useState<string>(
    product.variants[0]?.id ?? ""
  );

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ??
    product.variants[0] ??
    null;

  const uniqueColors = React.useMemo(() => {
    const map = new Map<string, ProductVariant>();
    for (const v of product.variants) {
      const color = getColorName(v);
      if (color && !map.has(color)) {
        map.set(color, v);
      }
    }
    return Array.from(map.entries());
  }, [product.variants]);

  const activeColor = activeVariant ? getColorName(activeVariant) : null;

  const sizeVariants = React.useMemo(() => {
    const filtered = activeColor
      ? product.variants.filter((v) => getColorName(v) === activeColor)
      : product.variants;
    return filtered.filter((v) => getSizeName(v) !== null);
  }, [activeColor, product.variants]);

  const primaryImage =
    activeVariant?.imageUrl ??
    product.ogImageUrl ??
    product.variants.find((v) => v.imageUrl)?.imageUrl ??
    null;

  const secondaryImage =
    product.variants.find(
      (v) => v.imageUrl && v.imageUrl !== primaryImage
    )?.imageUrl ?? null;

  const displayPrice = Number.parseFloat(
    activeVariant?.price ?? product.basePrice
  );
  const compareAt = activeVariant?.compareAtPrice
    ? Number.parseFloat(activeVariant.compareAtPrice)
    : product.compareAtPrice
      ? Number.parseFloat(product.compareAtPrice)
      : null;

  const discountPct =
    compareAt && compareAt > displayPrice
      ? Math.round(((compareAt - displayPrice) / compareAt) * 100)
      : null;

  const isPreorder = Boolean(
    activeVariant?.isPreorder || product.isPreorder
  );
  const isSoldOut = !product.inStock && !isPreorder;
  const wishlisted = isWishlisted(product.id);

  React.useEffect(() => {
    if (primaryImgRef.current?.complete) {
      setImgLoaded(true);
    }
  }, [primaryImage]);

  React.useEffect(() => {
    const el = cardRef.current;
    if (!el || impressedIds.has(product.id)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          impressedIds.add(product.id);
          apiClient.trackEvent({
            eventType: "product_impression",
            productId: product.id,
            variantId: activeVariant?.id ?? null,
          });
          observer.disconnect();
        }
      },
      { threshold: 0.35 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [product.id, activeVariant?.id]);

  return (
    <article
      ref={cardRef}
      className="group relative flex flex-col"
    >
      {/* 3:4 Portrait Lookbook Frame */}
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl border border-[var(--serein-border)] bg-[var(--serein-card)]">
        <Link href={`/products/${product.slug}`} className="relative block h-full w-full">
          {primaryImage ? (
            <>
              {!imgLoaded ? (
                <div className="absolute inset-0 animate-pulse bg-[var(--serein-card)]" />
              ) : null}
              <img
                ref={primaryImgRef}
                src={primaryImage}
                alt={product.title}
                loading={priority ? "eager" : "lazy"}
                fetchPriority={priority ? "high" : "auto"}
                decoding="async"
                onLoad={() => setImgLoaded(true)}
                className={`h-full w-full object-cover transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03] ${
                  imgLoaded ? "opacity-100" : "opacity-0"
                }`}
              />
              {secondaryImage ? (
                <img
                  src={secondaryImage}
                  alt={`${product.title} alternate view`}
                  loading="lazy"
                  decoding="async"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:opacity-100"
                />
              ) : null}
            </>
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs tracking-widest text-[var(--serein-muted)] uppercase">
              Serein Atelier
            </div>
          )}
        </Link>

        {/* Top-Left Semantic Status Badge */}
        <div className="pointer-events-none absolute top-3 left-3 flex flex-col gap-1.5">
          {isSoldOut ? (
            <span className="rounded-full bg-[var(--serein-stone-bg)] px-2.5 py-1 text-[10px] font-semibold tracking-wider text-[var(--serein-stone-ink)] uppercase">
              Sold Out
            </span>
          ) : isPreorder ? (
            <span className="rounded-full bg-[var(--serein-amber-bg)] px-2.5 py-1 text-[10px] font-semibold tracking-wider text-[var(--serein-amber-ink)] uppercase">
              Preorder
            </span>
          ) : discountPct ? (
            <span className="serein-tabular rounded-full bg-[var(--serein-terracotta)] px-2.5 py-1 text-[10px] font-semibold tracking-wider text-white uppercase">
              Save {discountPct}%
            </span>
          ) : null}
        </div>

        {/* Top-Right Wishlist Toggle */}
        <button
          type="button"
          onClick={() => toggleWishlist(product.id, activeVariant?.id)}
          aria-label={wishlisted ? "Remove from wishlist" : "Save to wishlist"}
          className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-[var(--serein-frosted)] text-[var(--serein-ink)] backdrop-blur-md transition-transform hover:scale-105"
        >
          <Heart
            className={`h-4 w-4 ${
              wishlisted
                ? "fill-[var(--serein-terracotta)] text-[var(--serein-terracotta)]"
                : ""
            }`}
          />
        </button>

        {/* Bottom Quick-Add Size Bar (on hover / desktop) */}
        {!isSoldOut && sizeVariants.length > 0 ? (
          <div className="absolute inset-x-2.5 bottom-2.5 hidden translate-y-2 rounded-lg border border-[var(--serein-border)] bg-[var(--serein-frosted)] p-2 opacity-0 backdrop-blur-md transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 sm:block">
            <div className="mb-1.5 flex items-center justify-between text-[10px] font-medium tracking-wider text-[var(--serein-muted)] uppercase">
              <span>Quick Add</span>
              <Plus className="h-3 w-3" />
            </div>
            <div className="flex flex-wrap gap-1">
              {sizeVariants.map((sv) => {
                const size = getSizeName(sv);
                const disabled = sv.availableQty <= 0 && !sv.isPreorder;
                return (
                  <button
                    key={sv.id}
                    type="button"
                    disabled={disabled || busyVariantId === sv.id}
                    onClick={() => addToBag(sv.id, 1, product.id)}
                    className="serein-tabular flex-1 rounded border border-[var(--serein-border)] bg-[var(--serein-surface)] px-2 py-1 text-[11px] font-medium text-[var(--serein-ink)] transition-colors hover:border-[var(--serein-ink)] hover:bg-[var(--serein-ink)] hover:text-[var(--serein-bg)] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>

      {/* Product Info */}
      <div className="mt-3 flex flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2">
          <Link
            href={`/products/${product.slug}`}
            className="text-sm font-medium text-[var(--serein-ink)] transition-colors hover:text-[var(--serein-terracotta)]"
          >
            {product.title}
          </Link>
        </div>

        <div className="serein-tabular flex items-baseline gap-2 text-sm">
          <span className="font-semibold text-[var(--serein-ink)]">
            {currencySymbol}
            {displayPrice.toLocaleString()}
          </span>
          {compareAt && compareAt > displayPrice ? (
            <span className="text-xs text-[var(--serein-muted)] line-through">
              {currencySymbol}
              {compareAt.toLocaleString()}
            </span>
          ) : null}
        </div>

        {/* Interactive Color Swatches */}
        {uniqueColors.length > 0 ? (
          <div className="-ml-1 mt-0.5 flex flex-wrap items-center gap-0.5">
            {uniqueColors.map(([colorName, variant]) => {
              const isSelected = activeColor === colorName;
              return (
                <button
                  key={colorName}
                  type="button"
                  title={colorName}
                  aria-label={`Select color ${colorName}`}
                  onClick={() => setSelectedVariantId(variant.id)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full"
                >
                  <span
                    className={`h-4 w-4 rounded-full border transition-transform ${
                      isSelected
                        ? "scale-110 border-[var(--serein-terracotta)] ring-1 ring-[var(--serein-terracotta)] ring-offset-2 ring-offset-[var(--serein-bg)]"
                        : "border-[var(--serein-border)] hover:scale-105"
                    }`}
                    style={{ backgroundColor: resolveSwatchColor(colorName) }}
                  />
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
    </article>
  );
}
