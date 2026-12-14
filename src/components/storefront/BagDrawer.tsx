"use client";

import * as React from "react";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useStorefront } from "./StorefrontProvider";

export function BagDrawer() {
  const {
    cart,
    bagOpen,
    setBagOpen,
    setCheckoutOpen,
    updateBagQty,
    busyVariantId,
    currencySymbol,
  } = useStorefront();

  if (!bagOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/35 backdrop-blur-xs"
        onClick={() => setBagOpen(false)}
      />
      <aside className="serein-frosted relative z-10 flex h-[100dvh] w-full max-w-md flex-col border-l border-[var(--serein-border)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--serein-border)] px-5 py-3.5 sm:px-6 sm:py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-[var(--serein-ink)]" />
            <h2 className="serein-display text-xl font-medium">
              Your Bag ({cart.itemCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setBagOpen(false)}
            aria-label="Close bag"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--serein-muted)] hover:bg-[var(--serein-card)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {cart.items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <ShoppingBag className="h-8 w-8 text-[var(--serein-muted)]/50" />
              <p className="mt-3 text-sm font-medium text-[var(--serein-ink)]">
                Your bag is empty
              </p>
              <p className="mt-1 text-xs text-[var(--serein-muted)]">
                Explore the collection to add pieces to your bag.
              </p>
              <Link
                href="/collections/all"
                onClick={() => setBagOpen(false)}
                className="mt-5 rounded-full bg-[var(--serein-ink)] px-5 py-2.5 text-xs font-medium tracking-wider text-[var(--serein-bg)] uppercase"
              >
                Explore Dresses
              </Link>
            </div>
          ) : (
            <ul className="space-y-4">
              {cart.items.map((item) => {
                const optionLabel = Object.entries(item.optionValues)
                  .map(([k, v]) => `${k}: ${v}`)
                  .join(" · ");
                const busy = busyVariantId === item.variantId;
                return (
                  <li
                    key={item.id}
                    className="flex gap-4 rounded-xl border border-[var(--serein-border)] bg-[var(--serein-surface)] p-3"
                  >
                    <Link
                      href={`/products/${item.productSlug}`}
                      onClick={() => setBagOpen(false)}
                      className="h-24 w-20 shrink-0 overflow-hidden rounded-lg bg-[var(--serein-card)]"
                    >
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.productTitle}
                          className="h-full w-full object-cover"
                        />
                      ) : null}
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/products/${item.productSlug}`}
                            onClick={() => setBagOpen(false)}
                            className="truncate text-sm font-medium text-[var(--serein-ink)]"
                          >
                            {item.productTitle}
                          </Link>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => updateBagQty(item.variantId, 0)}
                            aria-label="Remove item"
                            className="-mr-1.5 -mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--serein-muted)] hover:bg-[var(--serein-card)] hover:text-[var(--serein-ink)]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        {optionLabel ? (
                          <p className="mt-0.5 text-xs text-[var(--serein-muted)]">
                            {optionLabel}
                          </p>
                        ) : null}
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-full border border-[var(--serein-border)] bg-[var(--serein-bg)]">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              updateBagQty(item.variantId, item.quantity - 1)
                            }
                            aria-label="Decrease quantity"
                            className="px-3 py-2 text-[var(--serein-ink)] disabled:opacity-40"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="serein-tabular px-2.5 text-xs font-medium">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={
                              busy ||
                              (!item.isPreorder &&
                                item.quantity >= item.availableQty)
                            }
                            onClick={() =>
                              updateBagQty(item.variantId, item.quantity + 1)
                            }
                            aria-label="Increase quantity"
                            className="px-3 py-2 text-[var(--serein-ink)] disabled:opacity-40"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <p className="serein-tabular text-sm font-semibold text-[var(--serein-ink)]">
                          {currencySymbol}
                          {Number.parseFloat(item.lineTotal).toLocaleString()}
                        </p>
                      </div>
                      {!item.isPreorder && item.availableQty <= 0 ? (
                        <p className="mt-1.5 text-[11px] font-medium text-red-600">
                          Out of stock — please remove this item to checkout.
                        </p>
                      ) : !item.isPreorder &&
                        item.quantity > item.availableQty ? (
                        <p className="mt-1.5 text-[11px] font-medium text-amber-700">
                          Only {item.availableQty} left in stock — please reduce
                          quantity.
                        </p>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {cart.items.length > 0 ? (
          <div className="border-t border-[var(--serein-border)] bg-[var(--serein-surface)]/80 px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[var(--serein-muted)]">Subtotal</span>
              <span className="serein-tabular text-base font-semibold text-[var(--serein-ink)]">
                {currencySymbol}
                {Number.parseFloat(cart.subtotalAmount).toLocaleString()}
              </span>
            </div>
            <p className="mt-1 text-xs text-[var(--serein-muted)]">
              Delivery zone fee &amp; wallet credits calculated at checkout.
            </p>
            <button
              type="button"
              disabled={cart.items.some(
                (i) =>
                  !i.isPreorder &&
                  (i.availableQty <= 0 || i.quantity > i.availableQty)
              )}
              onClick={() => {
                setBagOpen(false);
                setCheckoutOpen(true);
              }}
              className="mt-4 w-full rounded-full bg-[var(--serein-ink)] py-3 text-xs font-semibold tracking-[0.12em] text-[var(--serein-bg)] uppercase transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              Proceed to Checkout
            </button>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
