"use client";

import * as React from "react";
import Link from "next/link";
import { useStorefront } from "./StorefrontProvider";

export function Footer() {
  const { cms, storeName } = useStorefront();
  const footerMenus = cms?.menus.footer ?? [];

  return (
    <footer className="border-t border-[var(--serein-border)] bg-[var(--serein-card)]/60">
      <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-12">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <p className="serein-display text-2xl font-semibold tracking-[0.14em] text-[var(--serein-ink)] uppercase">
              SEREIN
            </p>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[var(--serein-muted)]">
              Warm editorial atelier crafting timeless dresses, breathable linens,
              and considered silhouettes.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-[0.12em] text-[var(--serein-ink)] uppercase">
              Client Care
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[var(--serein-muted)]">
              <li>
                <Link
                  href="/orders/track"
                  className="transition-colors hover:text-[var(--serein-ink)]"
                >
                  Track Order &amp; Receipt
                </Link>
              </li>
              <li>
                <Link
                  href="/account"
                  className="transition-colors hover:text-[var(--serein-ink)]"
                >
                  Check Store Credit &amp; Coins
                </Link>
              </li>
              <li>
                <Link
                  href="/collections/all"
                  className="transition-colors hover:text-[var(--serein-ink)]"
                >
                  Shop All Dresses
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-[0.12em] text-[var(--serein-ink)] uppercase">
              Atelier Policies
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[var(--serein-muted)]">
              {footerMenus.length > 0 ? (
                footerMenus.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={item.urlOrPath}
                      className="transition-colors hover:text-[var(--serein-ink)]"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))
              ) : (
                <li className="text-xs text-[var(--serein-muted)]/70">
                  Policies coming soon.
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--serein-border)] pt-6 text-xs text-[var(--serein-muted)]">
          <p>
            &copy; {new Date().getFullYear()} {storeName}. All rights reserved.
          </p>
          <p>Cash on Delivery &amp; Online Payments · Nationwide Delivery</p>
        </div>
      </div>
    </footer>
  );
}
