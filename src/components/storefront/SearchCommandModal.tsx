"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Search, X } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import type { ProductListItem } from "@/types/api-contract";
import { useStorefront } from "./StorefrontProvider";

export function SearchCommandModal() {
  const { searchOpen, setSearchOpen, currencySymbol } = useStorefront();
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<ProductListItem[]>([]);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    if (!searchOpen) return;
    const trimmed = query.trim();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await apiClient.getProducts({
          q: trimmed || undefined,
          limit: 6,
        });
        setResults(res.items);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [query, searchOpen]);

  if (!searchOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-20 sm:pt-24">
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-xs"
        onClick={() => setSearchOpen(false)}
      />
      <div className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--serein-border)] bg-[var(--serein-surface)] shadow-2xl">
        <div className="flex items-center gap-3 border-b border-[var(--serein-border)] px-4 py-3.5">
          <Search className="h-4 w-4 text-[var(--serein-muted)]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search dresses, fabrics, silhouettes..."
            className="w-full bg-transparent text-sm text-[var(--serein-ink)] outline-none placeholder:text-[var(--serein-muted)]"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Close search"
            className="rounded-full p-1 text-[var(--serein-muted)] hover:bg-[var(--serein-card)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-3">
          {loading ? (
            <p className="px-3 py-6 text-center text-xs text-[var(--serein-muted)]">
              Searching atelier catalog...
            </p>
          ) : results.length === 0 ? (
            <p className="px-3 py-8 text-center text-xs text-[var(--serein-muted)]">
              {query.trim()
                ? `No pieces matching "${query.trim()}" yet.`
                : "No products published in catalog yet."}
            </p>
          ) : (
            <ul className="space-y-1">
              {results.map((item) => {
                const img = item.ogImageUrl ?? item.variants[0]?.imageUrl;
                return (
                  <li key={item.id}>
                    <Link
                      href={`/products/${item.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-[var(--serein-card)]"
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-[var(--serein-card)]">
                          {img ? (
                            <img
                              src={img}
                              alt={item.title}
                              className="h-full w-full object-cover"
                            />
                          ) : null}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-[var(--serein-ink)]">
                            {item.title}
                          </p>
                          <p className="serein-tabular text-xs text-[var(--serein-muted)]">
                            {currencySymbol}
                            {Number.parseFloat(item.basePrice).toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-[var(--serein-muted)]" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
