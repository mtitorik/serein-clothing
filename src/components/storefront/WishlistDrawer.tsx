"use client";

import * as React from "react";
import Link from "next/link";
import { Heart, ShoppingBag, Trash2, X } from "lucide-react";
import { useStorefront } from "./StorefrontProvider";

export function WishlistDrawer() {
  const {
    wishlist,
    wishlistOpen,
    setWishlistOpen,
    toggleWishlist,
    addToBag,
    currencySymbol,
  } = useStorefront();

  React.useEffect(() => {
    if (!wishlistOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        setWishlistOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [wishlistOpen, setWishlistOpen]);

  if (!wishlistOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/35 backdrop-blur-xs"
        onClick={() => setWishlistOpen(false)}
      />
      <aside className="serein-frosted relative z-10 flex h-[100dvh] w-full max-w-md flex-col border-l border-[var(--serein-border)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--serein-border)] px-5 py-3.5 sm:px-6 sm:py-4">
          <div className="flex items-center gap-2">
            <Heart className="h-4 w-4 text-[var(--serein-terracotta)]" />
            <h2 className="serein-display text-xl font-medium">
              Saved Pieces ({wishlist.items.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setWishlistOpen(false)}
            aria-label="Close wishlist"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--serein-muted)] hover:bg-[var(--serein-card)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {wishlist.items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <Heart className="h-8 w-8 text-[var(--serein-muted)]/50" />
              <p className="mt-3 text-sm font-medium text-[var(--serein-ink)]">
                Your wishlist is empty
              </p>
              <p className="mt-1 text-xs text-[var(--serein-muted)]">
                Save your favorite silhouettes and colorways for later.
              </p>
            </div>
          ) : (
            <ul className="space-y-4">
              {wishlist.items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center gap-4 rounded-xl border border-[var(--serein-border)] bg-[var(--serein-surface)] p-3"
                >
                  <Link
                    href={`/products/${item.slug}`}
                    onClick={() => setWishlistOpen(false)}
                    className="h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-[var(--serein-card)]"
                  >
                    {item.ogImageUrl ? (
                      <img
                        src={item.ogImageUrl}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    ) : null}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/products/${item.slug}`}
                      onClick={() => setWishlistOpen(false)}
                      className="block truncate text-sm font-medium text-[var(--serein-ink)] hover:text-[var(--serein-terracotta)]"
                    >
                      {item.title}
                    </Link>
                    <p className="serein-tabular mt-1 text-xs text-[var(--serein-muted)]">
                      {currencySymbol}
                      {Number.parseFloat(item.basePrice).toLocaleString()}
                    </p>
                    {item.variantId ? (
                      <button
                        type="button"
                        onClick={() => {
                          setWishlistOpen(false);
                          void addToBag(item.variantId!, 1, item.productId);
                        }}
                        className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[var(--serein-ink)] px-3 py-1.5 text-xs font-medium text-[var(--serein-ink)] transition-colors hover:bg-[var(--serein-ink)] hover:text-[var(--serein-bg)]"
                      >
                        <ShoppingBag className="h-3 w-3" /> Add to Bag
                      </button>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleWishlist(item.productId)}
                    aria-label="Remove from wishlist"
                    className="rounded-full p-2 text-[var(--serein-muted)] hover:bg-[var(--serein-card)] hover:text-[var(--serein-ink)]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}
