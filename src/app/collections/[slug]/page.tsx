"use client";

import * as React from "react";
import { useParams, useSearchParams } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import { BannerSlotCarousel } from "@/components/storefront/BannerSlotCarousel";
import { DressProductCard } from "@/components/storefront/DressProductCard";
import { StorefrontShell } from "@/components/storefront/StorefrontShell";
import { apiClient } from "@/lib/api-client";
import type { Category, ProductListItem } from "@/types/api-contract";

function CollectionContent() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const slug = params.slug ?? "all";

  const [categories, setCategories] = React.useState<Category[]>([]);
  const [products, setProducts] = React.useState<ProductListItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = React.useState(false);

  const [sort, setSort] = React.useState<"newest" | "price_asc" | "price_desc">(
    (searchParams.get("sort") as "newest" | "price_asc" | "price_desc") || "newest"
  );
  const [featuredOnly, setFeaturedOnly] = React.useState(
    searchParams.get("featured") === "true"
  );
  const [availability, setAvailability] = React.useState<
    "all" | "in_stock" | "preorder"
  >("all");
  const [colorFilter, setColorFilter] = React.useState<string>("");
  const [sizeFilter, setSizeFilter] = React.useState<string>("");
  const [minPrice, setMinPrice] = React.useState<string>("");
  const [maxPrice, setMaxPrice] = React.useState<string>("");
  const [debouncedMinPrice, setDebouncedMinPrice] = React.useState<string>("");
  const [debouncedMaxPrice, setDebouncedMaxPrice] = React.useState<string>("");
  const searchQuery = searchParams.get("q")?.trim() ?? "";

  React.useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedMinPrice(minPrice);
      setDebouncedMaxPrice(maxPrice);
    }, 300);
    return () => clearTimeout(t);
  }, [minPrice, maxPrice]);

  React.useEffect(() => {
    apiClient
      .getCategories()
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  React.useEffect(() => {
    let active = true;
    setLoading(true);
    apiClient
      .getProducts({
        category: slug === "all" ? undefined : slug,
        q: searchQuery || undefined,
        featured: featuredOnly || undefined,
        inStock: availability === "in_stock" ? true : undefined,
        minPrice: debouncedMinPrice ? Number(debouncedMinPrice) : undefined,
        maxPrice: debouncedMaxPrice ? Number(debouncedMaxPrice) : undefined,
        sort,
        limit: 100,
      })
      .then((res) => {
        if (active) setProducts(res.items);
      })
      .catch(() => {
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, searchQuery, featuredOnly, availability, debouncedMinPrice, debouncedMaxPrice, sort]);

  const availableColors = React.useMemo(() => {
    const set = new Set<string>();
    for (const p of products) {
      for (const v of p.variants) {
        const c = v.optionValues.Color ?? v.optionValues.Colour;
        if (c) set.add(c);
      }
    }
    return Array.from(set);
  }, [products]);

  const availableSizes = React.useMemo(() => {
    const set = new Set<string>();
    for (const p of products) {
      for (const v of p.variants) {
        if (v.optionValues.Size) set.add(v.optionValues.Size);
      }
    }
    return Array.from(set);
  }, [products]);

  const filteredProducts = React.useMemo(() => {
    return products.filter((p) => {
      if (availability === "preorder" && !p.isPreorder && !p.variants.some((v) => v.isPreorder)) {
        return false;
      }
      if (colorFilter || sizeFilter) {
        const hasMatchingVariant = p.variants.some((v) => {
          const matchesColor =
            !colorFilter ||
            (v.optionValues.Color ?? v.optionValues.Colour) === colorFilter;
          const matchesSize =
            !sizeFilter || v.optionValues.Size === sizeFilter;
          return matchesColor && matchesSize;
        });
        if (!hasMatchingVariant) return false;
      }
      return true;
    });
  }, [products, availability, colorFilter, sizeFilter]);

  const activeCategory = categories.find((c) => c.slug === slug);
  const title = searchQuery
    ? `Search: "${searchQuery}"`
    : slug === "all"
      ? featuredOnly
        ? "Featured Silhouettes"
        : "All Pieces"
      : activeCategory?.name ?? slug.replace(/-/g, " ");

  const filterControls = (
    <div className="space-y-5">
      <div>
        <label className="text-[11px] font-semibold tracking-wider text-[var(--serein-muted)] uppercase">
          Availability
        </label>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {(
            [
              { id: "all", label: "All" },
              { id: "in_stock", label: "In Stock" },
              { id: "preorder", label: "Preorder" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setAvailability(opt.id)}
              className={`rounded-full px-3 py-1 text-xs ${
                availability === opt.id
                  ? "bg-[var(--serein-ink)] text-[var(--serein-bg)]"
                  : "border border-[var(--serein-border)] bg-[var(--serein-surface)] text-[var(--serein-muted)]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {availableColors.length > 0 ? (
        <div>
          <label className="text-[11px] font-semibold tracking-wider text-[var(--serein-muted)] uppercase">
            Color
          </label>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {availableColors.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColorFilter(colorFilter === c ? "" : c)}
                className={`rounded-full px-3 py-1 text-xs ${
                  colorFilter === c
                    ? "bg-[var(--serein-terracotta)] text-white"
                    : "border border-[var(--serein-border)] bg-[var(--serein-surface)] text-[var(--serein-ink)]"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {availableSizes.length > 0 ? (
        <div>
          <label className="text-[11px] font-semibold tracking-wider text-[var(--serein-muted)] uppercase">
            Size
          </label>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {availableSizes.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSizeFilter(sizeFilter === s ? "" : s)}
                className={`rounded-full px-3 py-1 text-xs ${
                  sizeFilter === s
                    ? "bg-[var(--serein-ink)] text-[var(--serein-bg)]"
                    : "border border-[var(--serein-border)] bg-[var(--serein-surface)] text-[var(--serein-ink)]"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div>
        <label className="text-[11px] font-semibold tracking-wider text-[var(--serein-muted)] uppercase">
          Price Range
        </label>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            placeholder="Min"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            className="w-full rounded-lg border border-[var(--serein-border)] bg-[var(--serein-surface)] px-3 py-1.5 text-xs outline-none"
          />
          <input
            type="number"
            min={0}
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="w-full rounded-lg border border-[var(--serein-border)] bg-[var(--serein-surface)] px-3 py-1.5 text-xs outline-none"
          />
        </div>
      </div>

      <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--serein-ink)]">
        <input
          type="checkbox"
          checked={featuredOnly}
          onChange={(e) => setFeaturedOnly(e.target.checked)}
        />
        Featured pieces only
      </label>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-12">
      <BannerSlotCarousel
        slotKey="collection_top"
        variant="compact"
        className="mb-8"
      />
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--serein-border)] pb-6">
        <div>
          <h1 className="serein-display text-3xl font-medium capitalize text-[var(--serein-ink)] sm:text-4xl">
            {title}
          </h1>
          <p className="serein-tabular mt-1 text-xs text-[var(--serein-muted)]">
            {filteredProducts.length} piece{filteredProducts.length === 1 ? "" : "s"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--serein-border)] bg-[var(--serein-surface)] px-4 py-2 text-xs font-medium lg:hidden"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
          </button>

          <select
            value={sort}
            onChange={(e) =>
              setSort(e.target.value as "newest" | "price_asc" | "price_desc")
            }
            className="rounded-full border border-[var(--serein-border)] bg-[var(--serein-surface)] px-4 py-2 text-xs font-medium text-[var(--serein-ink)] outline-none"
          >
            <option value="newest">Sort: Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Desktop Filters */}
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-24 rounded-2xl border border-[var(--serein-border)] bg-[var(--serein-card)]/40 p-5">
            {filterControls}
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="aspect-[3/4] animate-pulse rounded-xl bg-[var(--serein-card)]"
                />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--serein-border)] bg-[var(--serein-card)]/40 px-6 py-16 text-center">
              <p className="serein-display text-2xl font-medium">
                No pieces match your selection
              </p>
              <p className="mt-2 text-xs text-[var(--serein-muted)]">
                Try adjusting your filters or check back soon for new arrivals.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5">
              {filteredProducts.map((p) => (
                <DressProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Slide-Over Filter Sheet */}
      {mobileFilterOpen ? (
        <div className="fixed inset-0 z-50 flex justify-end lg:hidden">
          <div
            className="fixed inset-0 bg-black/35 backdrop-blur-xs"
            onClick={() => setMobileFilterOpen(false)}
          />
          <aside className="relative z-10 flex h-[100dvh] w-80 max-w-[85vw] flex-col bg-[var(--serein-bg)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--serein-border)] px-6 py-4">
              <h2 className="serein-display text-xl font-medium">Filters</h2>
              <button
                type="button"
                aria-label="Close filters"
                onClick={() => setMobileFilterOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--serein-muted)] hover:bg-[var(--serein-card)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5">{filterControls}</div>
            <div className="border-t border-[var(--serein-border)] px-6 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="w-full rounded-full bg-[var(--serein-ink)] py-2.5 text-xs font-semibold tracking-wider text-[var(--serein-bg)] uppercase"
              >
                Show {filteredProducts.length}{" "}
                {filteredProducts.length === 1 ? "Piece" : "Pieces"}
              </button>
            </div>
          </aside>
        </div>
      ) : null}
    </div>
  );
}

export default function CollectionPage() {
  return (
    <StorefrontShell>
      <React.Suspense fallback={null}>
        <CollectionContent />
      </React.Suspense>
    </StorefrontShell>
  );
}
