"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Search, X } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import type { ProductListItem } from "@/types/api-contract";
import { useStorefront } from "./StorefrontProvider";

export function SearchCommandModal() {
  const router = useRouter();
  const { searchOpen, setSearchOpen, currencySymbol } = useStorefront();
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<ProductListItem[]>([]);
  const [total, setTotal] = React.useState(0);
  const [loading, setLoading] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(0);

  React.useEffect(() => {
    if (!searchOpen) return;
    let cancelled = false;
    const trimmed = query.trim();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await apiClient.getProducts({
          q: trimmed || undefined,
          limit: 6,
        });
        if (cancelled) return;
        setResults(res.items);
        setTotal(res.pagination.total);
        setActiveIndex(0);
      } catch {
        if (cancelled) return;
        setResults([]);
        setTotal(0);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, searchOpen]);

  React.useEffect(() => {
    if (!searchOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        setSearchOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [searchOpen, setSearchOpen]);

  if (!searchOpen) return null;

  function handleInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (results.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
    } else if (e.key === "Enter") {
      const target = results[activeIndex] ?? results[0];
      if (target) {
        e.preventDefault();
        setSearchOpen(false);
        router.push(`/products/${target.slug}`);
      }
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search catalog"
      className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-4 sm:pt-24"
    >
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
            onKeyDown={handleInputKeyDown}
            placeholder="Search dresses, fabrics, colors..."
            className="w-full bg-transparent text-base text-[var(--serein-ink)] outline-none placeholder:text-[var(--serein-muted)] sm:text-sm"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="rounded-full px-2 py-0.5 text-[11px] font-medium text-[var(--serein-muted)] transition-colors hover:bg-[var(--serein-card)] hover:text-[var(--serein-ink)]"
            >
              Clear
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Close search"
            className="rounded-full p-1 text-[var(--serein-muted)] hover:bg-[var(--serein-card)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60dvh] overflow-y-auto p-3 sm:max-h-96">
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
              {results.map((item, idx) => {
                const img = item.ogImageUrl ?? item.variants[0]?.imageUrl;
                const isActive = idx === activeIndex;
                return (
                  <li key={item.id}>
                    <Link
                      href={`/products/${item.slug}`}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => setSearchOpen(false)}
                      className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition-colors ${
                        isActive ? "bg-[var(--serein-card)]" : "hover:bg-[var(--serein-card)]"
                      }`}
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
                          <div className="flex items-center gap-2">
                            <p className="serein-tabular text-xs text-[var(--serein-muted)]">
                              {currencySymbol}
                              {Number.parseFloat(item.basePrice).toLocaleString()}
                            </p>
                            {item.compareAtPrice &&
                            Number.parseFloat(item.compareAtPrice) >
                              Number.parseFloat(item.basePrice) ? (
                              <p className="serein-tabular text-[11px] text-[var(--serein-muted)] line-through opacity-70">
                                {currencySymbol}
                                {Number.parseFloat(item.compareAtPrice).toLocaleString()}
                              </p>
                            ) : null}
                          </div>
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

        {!loading && total > results.length ? (
          <div className="border-t border-[var(--serein-border)] px-4 py-2.5 text-right text-xs">
            <Link
              href={
                query.trim()
                  ? `/collections/all?q=${encodeURIComponent(query.trim())}`
                  : "/collections/all"
              }
              onClick={() => setSearchOpen(false)}
              className="font-medium text-[var(--serein-ink)] underline underline-offset-4 hover:text-[var(--serein-terracotta)]"
            >
              View all {total} matching pieces →
            </Link>
          </div>
        ) : null}
      </div>
    </div>
  );
}
