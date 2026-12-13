"use client";

import * as React from "react";
import Link from "next/link";
import {
  Heart,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import { useStorefront } from "./StorefrontProvider";

export function Navbar() {
  const {
    cms,
    cart,
    wishlist,
    customer,
    setBagOpen,
    setSearchOpen,
    setWishlistOpen,
    setAccountOpen,
  } = useStorefront();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const navLinks = React.useMemo(
    () =>
      (cms?.menus.header ?? []).map((m) => ({
        label: m.label,
        href: m.urlOrPath,
      })),
    [cms?.menus.header]
  );

  return (
    <>
      <header className="serein-frosted sticky top-0 z-40 h-16 border-b border-[var(--serein-border)]">
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-12">
          {/* Left: Mobile Menu + Brand Wordmark */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--serein-ink)] transition-colors hover:bg-[var(--serein-card)] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link
              href="/"
              className="serein-display flex items-center gap-2 text-2xl font-semibold tracking-[0.14em] text-[var(--serein-ink)] uppercase"
            >
              {cms?.store.logoUrl ? (
                <img
                  src={cms.store.logoUrl}
                  alt={cms.store.storeName || "SEREIN"}
                  className="h-8 w-auto max-w-[140px] object-contain"
                />
              ) : (
                "SEREIN"
              )}
            </Link>
          </div>

          {/* Center: Tab Bar Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 lg:flex"
          >
            {navLinks.map((link) => (
              <Link
                key={`${link.label}-${link.href}`}
                href={link.href}
                className="text-xs font-medium tracking-[0.08em] text-[var(--serein-muted)] uppercase transition-colors hover:text-[var(--serein-ink)]"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Right: Search, Wishlist, Account, Bag */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search dresses (Cmd+K)"
              className="inline-flex h-9 items-center gap-2 rounded-full border border-transparent px-2.5 text-xs text-[var(--serein-muted)] transition-colors hover:border-[var(--serein-border)] hover:bg-[var(--serein-surface)] hover:text-[var(--serein-ink)]"
            >
              <Search className="h-4 w-4" />
              <span className="hidden md:inline">Search</span>
              <kbd className="hidden rounded border border-[var(--serein-border)] px-1.5 py-0.5 text-[10px] font-medium md:inline">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setWishlistOpen(true)}
              aria-label="Open wishlist"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--serein-ink)] transition-colors hover:bg-[var(--serein-card)]"
            >
              <Heart className="h-4 w-4" />
              {wishlist.items.length > 0 ? (
                <span className="serein-tabular absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--serein-terracotta)] px-1 text-[10px] font-semibold text-white">
                  {wishlist.items.length}
                </span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => setAccountOpen(true)}
              aria-label={customer ? "My Account" : "Sign in"}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--serein-ink)] transition-colors hover:bg-[var(--serein-card)]"
            >
              <User className="h-4 w-4" />
              {customer ? (
                <span className="absolute right-1.5 bottom-1.5 h-2 w-2 rounded-full bg-emerald-600 ring-2 ring-[var(--serein-bg)]" />
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => setBagOpen(true)}
              aria-label={
                cart.itemCount > 0
                  ? `Open shopping bag (${cart.itemCount} items)`
                  : "Open shopping bag"
              }
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--serein-ink)] transition-colors hover:bg-[var(--serein-card)]"
            >
              <ShoppingBag className="h-4 w-4" />
              {cart.itemCount > 0 ? (
                <span className="serein-tabular absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--serein-ink)] px-1 text-[10px] font-semibold text-[var(--serein-bg)] ring-2 ring-[var(--serein-bg)]">
                  {cart.itemCount}
                </span>
              ) : null}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/30 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-[var(--serein-bg)] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--serein-border)] pb-4">
              <span className="serein-display text-xl font-semibold tracking-[0.14em] uppercase">
                {cms?.store.logoUrl ? (
                  <img
                    src={cms.store.logoUrl}
                    alt={cms.store.storeName || "SEREIN"}
                    className="h-7 w-auto max-w-[120px] object-contain"
                  />
                ) : (
                  "SEREIN"
                )}
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-full p-1.5 text-[var(--serein-muted)] hover:bg-[var(--serein-card)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="mt-6 flex flex-col gap-4">
              {navLinks.map((link) => (
                <Link
                  key={`mobile-${link.label}-${link.href}`}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between text-sm font-medium tracking-wide text-[var(--serein-ink)]"
                >
                  <span>{link.label}</span>
                </Link>
              ))}
              <Link
                href="/account"
                onClick={() => setMobileMenuOpen(false)}
                className="text-sm font-medium tracking-wide text-[var(--serein-muted)]"
              >
                Wallet &amp; Account
              </Link>
            </nav>
          </aside>
        </div>
      ) : null}
    </>
  );
}
