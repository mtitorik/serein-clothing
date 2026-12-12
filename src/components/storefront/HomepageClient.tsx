"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import type { Category, ProductListItem } from "@/types/api-contract";
import { DressProductCard } from "./DressProductCard";
import { useStorefront } from "./StorefrontProvider";

export function HomepageClient({
  initialCategories,
  initialProducts,
}: {
  initialCategories?: Category[];
  initialProducts?: ProductListItem[];
}) {
  const { cms } = useStorefront();
  const [categories, setCategories] = React.useState<Category[]>(
    initialCategories ?? []
  );
  const [products, setProducts] = React.useState<ProductListItem[]>(
    initialProducts ?? []
  );
  const [selectedCategory, setSelectedCategory] = React.useState<string>("all");
  const [loading, setLoading] = React.useState(!initialProducts);
  const [heroIndex, setHeroIndex] = React.useState(0);
  const [heroLoaded, setHeroLoaded] = React.useState(false);
  const heroImgRef = React.useRef<HTMLImageElement | null>(null);
  const isInitialMountRef = React.useRef(true);

  React.useEffect(() => {
    if (initialCategories && initialProducts) return;
    let active = true;
    Promise.all([
      initialCategories
        ? Promise.resolve(initialCategories)
        : apiClient.getCategories().catch(() => [] as Category[]),
      initialProducts
        ? Promise.resolve(initialProducts)
        : apiClient
            .getProducts({ limit: 12, sort: "newest" })
            .then((r) => r.items)
            .catch(() => [] as ProductListItem[]),
    ])
      .then(([cats, prods]) => {
        if (!active) return;
        setCategories(cats);
        setProducts(prods);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialCategories, initialProducts]);

  React.useEffect(() => {
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      if (initialProducts && selectedCategory === "all") return;
    }
    let active = true;
    setLoading(true);
    apiClient
      .getProducts({
        category: selectedCategory === "all" ? undefined : selectedCategory,
        limit: 12,
        sort: "newest",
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
  }, [selectedCategory, initialProducts]);

  const slides = cms?.heroSlides ?? [];
  const activeSlide = slides[heroIndex % Math.max(1, slides.length)] ?? null;
  const spotlightBanner = cms?.banners[0] ?? null;

  React.useEffect(() => {
    if (heroImgRef.current?.complete) {
      setHeroLoaded(true);
    }
  }, [activeSlide?.desktopImageUrl]);

  React.useEffect(() => {
    if (slides.length <= 1) return;
    const id = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(id);
  }, [slides.length]);

  return (
    <div className="pb-20">
      {/* 1. Editorial Campaign Hero */}
      <section className="mx-auto max-w-[1440px] px-4 pt-6 sm:px-6 lg:px-12 lg:pt-8">
        {activeSlide ? (
          <div className="grid overflow-hidden rounded-3xl border border-[var(--serein-border)] bg-[var(--serein-card)] lg:h-[540px] lg:grid-cols-12">
            <div className="flex flex-col justify-between p-8 sm:p-12 lg:col-span-5 lg:p-14">
              <div className="inline-flex w-fit items-center rounded-full border border-[var(--serein-border)] bg-[var(--serein-bg)] px-3 py-1 text-[11px] font-medium tracking-[0.12em] text-[var(--serein-muted)] uppercase">
                Atelier Edit
              </div>

              <div className="my-8 lg:my-0">
                <h1 className="serein-display text-4xl leading-[1.05] font-medium text-[var(--serein-ink)] sm:text-5xl lg:text-6xl">
                  {activeSlide.title}
                </h1>
                {activeSlide.subtitle ? (
                  <p className="mt-4 max-w-md text-sm leading-relaxed text-[var(--serein-muted)] sm:text-base">
                    {activeSlide.subtitle}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <Link
                  href={activeSlide.ctaUrl ?? "/collections/all"}
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--serein-ink)] px-6 py-3 text-xs font-semibold tracking-[0.12em] text-[var(--serein-bg)] uppercase transition-opacity hover:opacity-90"
                >
                  {activeSlide.ctaLabel ?? "Explore Collection"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>

                {slides.length > 1 ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setHeroIndex(
                          (prev) => (prev - 1 + slides.length) % slides.length
                        )
                      }
                      aria-label="Previous slide"
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--serein-border)] bg-[var(--serein-bg)] text-[var(--serein-ink)] hover:border-[var(--serein-ink)]"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </button>
                    <div className="flex items-center gap-1.5 px-1">
                      {slides.map((s, i) => (
                        <button
                          key={s.id}
                          type="button"
                          aria-label={`Slide ${i + 1}`}
                          onClick={() => setHeroIndex(i)}
                          className={`h-1.5 rounded-full transition-all ${
                            i === heroIndex % slides.length
                              ? "w-5 bg-[var(--serein-ink)]"
                              : "w-1.5 bg-[var(--serein-border)]"
                          }`}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setHeroIndex((prev) => (prev + 1) % slides.length)
                      }
                      aria-label="Next slide"
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--serein-border)] bg-[var(--serein-bg)] text-[var(--serein-ink)] hover:border-[var(--serein-ink)]"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="relative h-[340px] bg-[var(--serein-card)] sm:h-[440px] lg:col-span-7 lg:h-[540px]">
              {!heroLoaded ? (
                <div className="absolute inset-0 animate-pulse bg-[var(--serein-card)]" />
              ) : null}
              <img
                ref={heroImgRef}
                src={activeSlide.desktopImageUrl}
                alt={activeSlide.title}
                loading="eager"
                fetchPriority="high"
                decoding="async"
                onLoad={() => setHeroLoaded(true)}
                className={`h-full w-full object-cover object-center transition-opacity duration-300 ${
                  heroLoaded ? "opacity-100" : "opacity-0"
                }`}
              />
            </div>
          </div>
        ) : (
          <div className="grid overflow-hidden rounded-3xl border border-[var(--serein-border)] bg-[var(--serein-card)] p-8 sm:p-12 lg:grid-cols-12 lg:p-16">
            <div className="lg:col-span-7">
              <p className="text-[11px] font-semibold tracking-[0.18em] text-[var(--serein-terracotta)] uppercase">
                Serein Clothing · Atelier
              </p>
              <h1 className="serein-display mt-3 text-4xl leading-[1.06] font-medium text-[var(--serein-ink)] sm:text-5xl lg:text-6xl">
                Quietly Sculpted Silhouettes
              </h1>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-[var(--serein-muted)] sm:text-base">
                Considered silhouettes crafted in breathable European linen,
                mulberry silk, and fine-gauge knitwear.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/collections/all"
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--serein-ink)] px-6 py-3 text-xs font-semibold tracking-[0.12em] text-[var(--serein-bg)] uppercase"
                >
                  Browse Catalog <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 2. Curated Dress Collections Bento */}
      <section className="mx-auto mt-14 max-w-[1440px] px-4 sm:px-6 lg:mt-20 lg:px-12">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.16em] text-[var(--serein-muted)] uppercase">
              Curated Edits
            </p>
            <h2 className="serein-display mt-1 text-3xl font-medium text-[var(--serein-ink)] sm:text-4xl">
              Shop by Collection
            </h2>
          </div>
          <Link
            href="/collections/all"
            className="text-xs font-medium tracking-wider text-[var(--serein-ink)] uppercase underline underline-offset-4"
          >
            View All
          </Link>
        </div>

        {categories.length > 0 ? (
          <div className="mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 sm:grid sm:grid-cols-3 sm:overflow-visible sm:pb-0">
            {categories.map((cat, idx) => (
              <Link
                key={cat.id}
                href={`/collections/${cat.slug}`}
                className={`group relative flex min-w-[75vw] snap-start flex-col justify-end overflow-hidden rounded-2xl border border-[var(--serein-border)] bg-[var(--serein-card)] p-6 sm:min-w-0 ${
                  idx === 0 && categories.length === 3
                    ? "sm:col-span-2 aspect-[16/10]"
                    : "aspect-[4/5]"
                }`}
              >
                {cat.imageUrl ? (
                  <img
                    src={cat.imageUrl}
                    alt={cat.name}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : null}
                <div className="relative z-10 rounded-xl bg-[var(--serein-frosted)] p-4 backdrop-blur-md">
                  <h3 className="serein-display text-2xl font-medium text-[var(--serein-ink)]">
                    {cat.name}
                  </h3>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--serein-muted)]">
                    Explore Edit <ArrowRight className="h-3 w-3" />
                  </p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-dashed border-[var(--serein-border)] bg-[var(--serein-card)]/40 px-6 py-10 text-center">
            <p className="text-sm font-medium text-[var(--serein-ink)]">
              No collections published yet
            </p>
            <p className="mt-1 text-xs text-[var(--serein-muted)]">
              Curated collections will appear here soon.
            </p>
          </div>
        )}
      </section>

      {/* 3. Trending Colorways & New Arrivals Grid */}
      <section className="mx-auto mt-14 max-w-[1440px] px-4 sm:px-6 lg:mt-20 lg:px-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.16em] text-[var(--serein-muted)] uppercase">
              The Lookbook
            </p>
            <h2 className="serein-display mt-1 text-3xl font-medium text-[var(--serein-ink)] sm:text-4xl">
              Featured Silhouettes
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                selectedCategory === "all"
                  ? "bg-[var(--serein-ink)] text-[var(--serein-bg)]"
                  : "border border-[var(--serein-border)] bg-[var(--serein-surface)] text-[var(--serein-muted)] hover:text-[var(--serein-ink)]"
              }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                  selectedCategory === cat.slug
                    ? "bg-[var(--serein-ink)] text-[var(--serein-bg)]"
                    : "border border-[var(--serein-border)] bg-[var(--serein-surface)] text-[var(--serein-muted)] hover:text-[var(--serein-ink)]"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 lg:gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="aspect-[3/4] animate-pulse rounded-xl bg-[var(--serein-card)]"
              />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-[var(--serein-border)] bg-[var(--serein-card)]/40 px-6 py-14 text-center">
            <p className="serein-display text-2xl font-medium text-[var(--serein-ink)]">
              No pieces published yet
            </p>
            <p className="mx-auto mt-2 max-w-md text-xs text-[var(--serein-muted)]">
              New silhouettes and colorways will appear here as they are
              released.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 lg:gap-6">
            {products.map((product, idx) => (
              <DressProductCard
                key={product.id}
                product={product}
                priority={idx < 4}
              />
            ))}
          </div>
        )}
      </section>

      {/* 4. Fabric & Color Story Spotlight (CMS Banner) */}
      {spotlightBanner ? (
        <section className="mx-auto mt-16 max-w-[1440px] px-4 sm:px-6 lg:mt-24 lg:px-12">
          <Link
            href={spotlightBanner.targetUrl ?? "/collections/all"}
            className="group relative block overflow-hidden rounded-3xl border border-[var(--serein-border)] bg-[var(--serein-card)]"
          >
            <div className="grid items-center lg:grid-cols-2">
              <div className="p-8 sm:p-12 lg:p-16">
                <p className="text-[11px] font-semibold tracking-[0.16em] text-[var(--serein-terracotta)] uppercase">
                  Atelier Craftsmanship
                </p>
                <h2 className="serein-display mt-2 text-3xl font-medium text-[var(--serein-ink)] sm:text-4xl">
                  {spotlightBanner.title}
                </h2>
                <span className="mt-5 inline-flex items-center gap-2 text-xs font-semibold tracking-[0.12em] text-[var(--serein-ink)] uppercase">
                  Discover Story <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="aspect-[16/10] w-full overflow-hidden">
                <img
                  src={spotlightBanner.imageUrl}
                  alt={spotlightBanner.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </div>
            </div>
          </Link>
        </section>
      ) : null}
    </div>
  );
}
