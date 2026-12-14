"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { Heart, Ruler, ShoppingBag, Star, Zap } from "lucide-react";
import { SizeGuideDrawer } from "@/components/storefront/SizeGuideDrawer";
import { StorefrontShell } from "@/components/storefront/StorefrontShell";
import { useStorefront } from "@/components/storefront/StorefrontProvider";
import { apiClient } from "@/lib/api-client";
import type { ProductDetail, ProductVariant } from "@/types/api-contract";

function ProductDetailContent() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const slug = params.slug;

  const {
    currencySymbol,
    addToBag,
    toggleWishlist,
    isWishlisted,
    setCheckoutOpen,
    busyVariantId,
  } = useStorefront();

  const [product, setProduct] = React.useState<ProductDetail | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [notFound, setNotFound] = React.useState(false);

  const [selectedColor, setSelectedColor] = React.useState<string>("");
  const [selectedVariantId, setSelectedVariantId] = React.useState<string>("");
  const [sizeGuideOpen, setSizeGuideOpen] = React.useState(false);

  // Review form
  const [reviewerName, setReviewerName] = React.useState("");
  const [rating, setRating] = React.useState(5);
  const [comment, setComment] = React.useState("");
  const [reviewSubmitted, setReviewSubmitted] = React.useState(false);

  React.useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    apiClient
      .getProductBySlug(slug)
      .then((res) => {
        if (!active) return;
        if (res.type === "redirect") {
          router.replace(`/products/${res.redirect.newSlug}`);
          return;
        }
        setProduct(res.product);
        const first =
          res.product.variants.find(
            (v) => v.availableQty > 0 || v.isPreorder
          ) ?? res.product.variants[0];
        if (first) {
          setSelectedVariantId(first.id);
          const color =
            first.optionValues.Color ?? first.optionValues.Colour ?? "";
          setSelectedColor(color);
        }
        apiClient.trackEvent({
          eventType: "product_view",
          productId: res.product.id,
          variantId: first?.id ?? null,
        });
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, router]);

  const colors = React.useMemo(() => {
    if (!product) return [];
    const set = new Set<string>();
    for (const v of product.variants) {
      const c = v.optionValues.Color ?? v.optionValues.Colour;
      if (c) set.add(c);
    }
    return Array.from(set);
  }, [product]);

  const activeVariant: ProductVariant | null = React.useMemo(() => {
    if (!product) return null;
    return (
      product.variants.find((v) => v.id === selectedVariantId) ??
      product.variants[0] ??
      null
    );
  }, [product, selectedVariantId]);

  const sizeOptions = React.useMemo(() => {
    if (!product) return [];
    if (!selectedColor) return product.variants;
    return product.variants.filter(
      (v) => (v.optionValues.Color ?? v.optionValues.Colour) === selectedColor
    );
  }, [product, selectedColor]);

  const galleryImages = React.useMemo(() => {
    if (!product) return [];
    const imgs: string[] = [];
    if (activeVariant?.imageUrl) imgs.push(activeVariant.imageUrl);
    if (product.ogImageUrl && !imgs.includes(product.ogImageUrl)) {
      imgs.push(product.ogImageUrl);
    }
    for (const v of product.variants) {
      if (v.imageUrl && !imgs.includes(v.imageUrl)) imgs.push(v.imageUrl);
    }
    return imgs;
  }, [product, activeVariant]);

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!product || !reviewerName.trim()) return;
    try {
      await apiClient.submitReview(product.slug, {
        reviewerName: reviewerName.trim(),
        rating,
        comment: comment.trim() || undefined,
      });
      setReviewSubmitted(true);
      setReviewerName("");
      setComment("");
    } catch {
      // Keep form state on error so buyer can retry
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-12">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="aspect-[3/4] animate-pulse rounded-2xl bg-[var(--serein-card)] lg:col-span-7" />
          <div className="h-96 animate-pulse rounded-2xl bg-[var(--serein-card)] lg:col-span-5" />
        </div>
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h1 className="serein-display text-3xl font-medium">Piece Not Found</h1>
        <p className="mt-2 text-sm text-[var(--serein-muted)]">
          This piece may have been archived or moved.
        </p>
      </div>
    );
  }

  const price = Number.parseFloat(activeVariant?.price ?? product.basePrice);
  const compareAt = activeVariant?.compareAtPrice
    ? Number.parseFloat(activeVariant.compareAtPrice)
    : product.compareAtPrice
      ? Number.parseFloat(product.compareAtPrice)
      : null;

  const isPreorder = Boolean(activeVariant?.isPreorder || product.isPreorder);
  const availableQty = activeVariant?.availableQty ?? 0;
  const soldOut = !isPreorder && availableQty <= 0;
  const wishlisted = isWishlisted(product.id);

  return (
    <>
      <div className="mx-auto max-w-[1440px] px-4 py-8 pb-28 sm:px-6 lg:px-12 lg:py-12">
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Gallery: Swipeable on mobile, 2-col editorial stack on desktop */}
          <div className="lg:col-span-7">
            {galleryImages.length > 0 ? (
              <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 lg:grid lg:grid-cols-2 lg:gap-4 lg:overflow-visible">
                {galleryImages.map((src, i) => (
                  <div
                    key={`${src}-${i}`}
                    className="aspect-[3/4] min-w-[85vw] snap-center overflow-hidden rounded-2xl border border-[var(--serein-border)] bg-[var(--serein-card)] lg:min-w-0"
                  >
                    <img
                      src={src}
                      alt={`${product.title} view ${i + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex aspect-[3/4] items-center justify-center rounded-2xl border border-[var(--serein-border)] bg-[var(--serein-card)] text-xs tracking-widest text-[var(--serein-muted)] uppercase">
                Serein Atelier Lookbook
              </div>
            )}
          </div>

          {/* Sticky Details Column */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-24">
              <div className="flex items-start justify-between gap-4">
                <h1 className="serein-display text-3xl font-medium text-[var(--serein-ink)] sm:text-4xl">
                  {product.title}
                </h1>
                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id, activeVariant?.id)}
                  aria-label="Toggle wishlist"
                  className="rounded-full border border-[var(--serein-border)] p-2.5 hover:bg-[var(--serein-card)]"
                >
                  <Heart
                    className={`h-4 w-4 ${
                      wishlisted
                        ? "fill-[var(--serein-terracotta)] text-[var(--serein-terracotta)]"
                        : ""
                    }`}
                  />
                </button>
              </div>

              <div className="serein-tabular mt-3 flex items-baseline gap-3">
                <span className="text-xl font-semibold text-[var(--serein-ink)]">
                  {currencySymbol}
                  {price.toLocaleString()}
                </span>
                {compareAt && compareAt > price ? (
                  <span className="text-sm text-[var(--serein-muted)] line-through">
                    {currencySymbol}
                    {compareAt.toLocaleString()}
                  </span>
                ) : null}
              </div>

              {/* Stock / Preorder Status */}
              <div className="mt-3">
                {soldOut ? (
                  <span className="inline-block rounded-full bg-[var(--serein-stone-bg)] px-3 py-1 text-xs font-medium text-[var(--serein-stone-ink)]">
                    Sold Out
                  </span>
                ) : isPreorder ? (
                  <span className="inline-block rounded-full bg-[var(--serein-amber-bg)] px-3 py-1 text-xs font-medium text-[var(--serein-amber-ink)]">
                    Preorder — Made to Order
                  </span>
                ) : (
                  <span className="serein-tabular inline-block rounded-full bg-[var(--serein-emerald-bg)] px-3 py-1 text-xs font-medium text-[var(--serein-emerald-ink)]">
                    {availableQty <= 5
                      ? `Only ${availableQty} left`
                      : `In Stock (${availableQty} available)`}
                  </span>
                )}
              </div>

              {/* Color Swatches */}
              {colors.length > 0 ? (
                <div className="mt-6">
                  <p className="text-xs font-semibold tracking-wider text-[var(--serein-muted)] uppercase">
                    Color: <span className="text-[var(--serein-ink)]">{selectedColor}</span>
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {colors.map((c) => {
                      const firstMatch = product.variants.find(
                        (v) => (v.optionValues.Color ?? v.optionValues.Colour) === c
                      );
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => {
                            setSelectedColor(c);
                            if (firstMatch) setSelectedVariantId(firstMatch.id);
                          }}
                          className={`rounded-full border px-4 py-1.5 text-xs font-medium transition-colors ${
                            selectedColor === c
                              ? "border-[var(--serein-ink)] bg-[var(--serein-ink)] text-[var(--serein-bg)]"
                              : "border-[var(--serein-border)] bg-[var(--serein-surface)] text-[var(--serein-ink)]"
                          }`}
                        >
                          {c}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {/* Size Pills */}
              {sizeOptions.length > 0 ? (
                <div className="mt-6">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold tracking-wider text-[var(--serein-muted)] uppercase">
                      Select Size
                    </p>
                    <button
                      type="button"
                      onClick={() => setSizeGuideOpen(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--serein-terracotta)] underline underline-offset-4"
                    >
                      <Ruler className="h-3.5 w-3.5" /> Size Guide &amp; Care
                    </button>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {sizeOptions.map((v) => {
                      const label =
                        v.optionValues.Size ??
                        Object.values(v.optionValues).join(" / ") ??
                        v.sku;
                      const isSelected = activeVariant?.id === v.id;
                      const out = v.availableQty <= 0 && !v.isPreorder;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          disabled={out}
                          onClick={() => setSelectedVariantId(v.id)}
                          className={`serein-tabular min-w-12 rounded-xl border px-4 py-2 text-xs font-medium transition-colors ${
                            isSelected
                              ? "border-[var(--serein-ink)] bg-[var(--serein-ink)] text-[var(--serein-bg)]"
                              : "border-[var(--serein-border)] bg-[var(--serein-surface)] text-[var(--serein-ink)] hover:border-[var(--serein-ink)]"
                          } disabled:cursor-not-allowed disabled:opacity-40`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {/* Desktop Action Buttons */}
              <div className="mt-8 hidden gap-3 sm:flex">
                <button
                  type="button"
                  disabled={!activeVariant || soldOut || busyVariantId === activeVariant?.id}
                  onClick={() =>
                    activeVariant && addToBag(activeVariant.id, 1, product.id)
                  }
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[var(--serein-ink)] py-3.5 text-xs font-semibold tracking-[0.12em] text-[var(--serein-bg)] uppercase transition-opacity hover:opacity-90 disabled:opacity-40"
                >
                  <ShoppingBag className="h-4 w-4" />
                  {soldOut ? "Sold Out" : "Add to Bag"}
                </button>
                <button
                  type="button"
                  disabled={!activeVariant || soldOut || busyVariantId === activeVariant?.id}
                  onClick={async () => {
                    if (!activeVariant) return;
                    await addToBag(activeVariant.id, 1, product.id, {
                      openBag: false,
                    });
                    setCheckoutOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-[var(--serein-ink)] px-6 py-3.5 text-xs font-semibold tracking-[0.12em] text-[var(--serein-ink)] uppercase transition-colors hover:bg-[var(--serein-card)] disabled:opacity-40"
                >
                  <Zap className="h-3.5 w-3.5" /> Express
                </button>
              </div>

              {/* Description */}
              {product.descriptionHtml ? (
                <div
                  className="prose prose-sm mt-8 border-t border-[var(--serein-border)] pt-6 text-sm leading-relaxed text-[var(--serein-muted)]"
                  dangerouslySetInnerHTML={{ __html: product.descriptionHtml }}
                />
              ) : null}
            </div>
          </div>
        </div>

        {/* Verified Reviews */}
        <section className="mt-16 border-t border-[var(--serein-border)] pt-12">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h2 className="serein-display text-2xl font-medium">
                Client Reviews ({product.reviews.count})
              </h2>
              {product.reviews.items.length === 0 ? (
                <p className="mt-3 text-xs text-[var(--serein-muted)]">
                  No approved reviews yet for this piece.
                </p>
              ) : (
                <ul className="mt-6 space-y-4">
                  {product.reviews.items.map((rev) => (
                    <li
                      key={rev.id}
                      className="rounded-2xl border border-[var(--serein-border)] bg-[var(--serein-surface)] p-5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-[var(--serein-ink)]">
                          {rev.reviewerName}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--serein-terracotta)]">
                          <Star className="h-3.5 w-3.5 fill-current" />
                          {rev.rating}/5
                        </span>
                      </div>
                      {rev.comment ? (
                        <p className="mt-2 text-sm text-[var(--serein-muted)]">
                          {rev.comment}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="lg:col-span-5">
              <form
                onSubmit={handleReviewSubmit}
                className="space-y-3 rounded-2xl border border-[var(--serein-border)] bg-[var(--serein-card)]/50 p-6"
              >
                <h3 className="text-xs font-semibold tracking-wider text-[var(--serein-ink)] uppercase">
                  Share Your Impression
                </h3>
                {reviewSubmitted ? (
                  <p className="text-xs text-emerald-700">
                    Thank you — your review has been submitted for moderation.
                  </p>
                ) : null}
                <input
                  required
                  placeholder="Your Name"
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                  className="w-full rounded-lg border border-[var(--serein-border)] bg-[var(--serein-surface)] px-3 py-2 text-sm outline-none"
                />
                <select
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="w-full rounded-lg border border-[var(--serein-border)] bg-[var(--serein-surface)] px-3 py-2 text-sm outline-none"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} Stars
                    </option>
                  ))}
                </select>
                <textarea
                  rows={3}
                  placeholder="How does the fabric and silhouette feel?"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="w-full rounded-lg border border-[var(--serein-border)] bg-[var(--serein-surface)] px-3 py-2 text-sm outline-none"
                />
                <button
                  type="submit"
                  className="w-full rounded-full bg-[var(--serein-ink)] py-2.5 text-xs font-semibold tracking-wider text-[var(--serein-bg)] uppercase"
                >
                  Submit Review
                </button>
              </form>
            </div>
          </div>
        </section>
      </div>

      {/* Mobile Sticky Bottom Add-to-Bag Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-2.5 border-t border-[var(--serein-border)] bg-[var(--serein-bg)]/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(0,0,0,0.06)] backdrop-blur-md sm:hidden">
        <div className="min-w-0 flex-1">
          <p className="serein-tabular text-sm font-semibold text-[var(--serein-ink)]">
            {currencySymbol}
            {price.toLocaleString()}
          </p>
          <p className="truncate text-[11px] text-[var(--serein-muted)]">
            {activeVariant
              ? Object.values(activeVariant.optionValues).join(" · ")
              : product.title}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            disabled={!activeVariant || soldOut || busyVariantId === activeVariant?.id}
            onClick={async () => {
              if (!activeVariant) return;
              await addToBag(activeVariant.id, 1, product.id, { openBag: false });
              setCheckoutOpen(true);
            }}
            className="inline-flex items-center gap-1 rounded-full border border-[var(--serein-ink)] px-3.5 py-2.5 text-xs font-semibold tracking-wider text-[var(--serein-ink)] uppercase disabled:opacity-40"
          >
            <Zap className="h-3.5 w-3.5" /> Buy
          </button>
          <button
            type="button"
            disabled={!activeVariant || soldOut || busyVariantId === activeVariant?.id}
            onClick={() =>
              activeVariant && addToBag(activeVariant.id, 1, product.id)
            }
            className="rounded-full bg-[var(--serein-ink)] px-4 py-2.5 text-xs font-semibold tracking-wider text-[var(--serein-bg)] uppercase disabled:opacity-40"
          >
            {soldOut ? "Sold Out" : "Add to Bag"}
          </button>
        </div>
      </div>

      <SizeGuideDrawer
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        productTitle={product.title}
        specs={product.specs}
      />
    </>
  );
}

export default function ProductPage() {
  return (
    <StorefrontShell>
      <ProductDetailContent />
    </StorefrontShell>
  );
}
