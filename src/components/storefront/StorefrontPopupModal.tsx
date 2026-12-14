"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import type { StorefrontPopup } from "@/types/api-contract";
import { useStorefront } from "./StorefrontProvider";

export function StorefrontPopupModal() {
  const { cms } = useStorefront();
  const pathname = usePathname();
  const [popup, setPopup] = React.useState<StorefrontPopup | null>(null);
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    const pageKey =
      pathname === "/"
        ? "home"
        : pathname.startsWith("/products/")
          ? "product"
          : pathname.startsWith("/collections/")
            ? "collection"
            : null;
    if (!pageKey) return;

    let active = true;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const ssrPopups = cms?.popups;
    const loadPopups = ssrPopups
      ? Promise.resolve(
          ssrPopups.filter(
            (p) => p.targetPage === "all" || p.targetPage === pageKey
          )
        )
      : apiClient.getPopups(pageKey);

    loadPopups
      .then((list) => {
        if (!active || list.length === 0) return;
        const first = list[0]!;
        const storageKey = `serein_popup_seen_${first.id}`;
        if (
          first.frequency === "once_per_session" &&
          typeof window !== "undefined" &&
          window.sessionStorage.getItem(storageKey)
        ) {
          return;
        }
        setPopup(first);
        const delayMs =
          first.triggerType === "delay"
            ? Math.max(0, (first.triggerValue ?? 4) * 1000)
            : 1500;
        timer = setTimeout(() => {
          if (!active) return;
          setOpen(true);
          if (typeof window !== "undefined") {
            window.sessionStorage.setItem(storageKey, "1");
          }
        }, delayMs);
      })
      .catch(() => undefined);

    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [pathname, cms?.popups]);

  if (!open || !popup) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-xs"
        onClick={() => setOpen(false)}
      />
      <div className="relative z-10 grid w-full max-w-2xl overflow-hidden rounded-3xl border border-[var(--serein-border)] bg-[var(--serein-bg)] shadow-2xl sm:grid-cols-2">
        {popup.imageUrl ? (
          <div className="hidden aspect-[4/5] bg-[var(--serein-card)] sm:block">
            <img
              src={popup.imageUrl}
              alt={popup.title}
              className="h-full w-full object-cover"
            />
          </div>
        ) : null}

        <div
          className={`flex flex-col justify-between p-7 sm:p-8 ${
            popup.imageUrl ? "" : "sm:col-span-2"
          }`}
        >
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close offer popup"
              className="rounded-full p-1.5 text-[var(--serein-muted)] hover:bg-[var(--serein-card)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="my-4">
            <h2 className="serein-display text-3xl font-medium text-[var(--serein-ink)]">
              {popup.title}
            </h2>
            {popup.subtitle ? (
              <p className="mt-3 text-sm leading-relaxed text-[var(--serein-muted)]">
                {popup.subtitle}
              </p>
            ) : null}
          </div>

          {popup.ctaUrl ? (
            <Link
              href={popup.ctaUrl}
              onClick={() => setOpen(false)}
              className="block w-full rounded-full bg-[var(--serein-ink)] py-3 text-center text-xs font-semibold tracking-[0.12em] text-[var(--serein-bg)] uppercase transition-opacity hover:opacity-90"
            >
              {popup.ctaLabel ?? "Explore Collection"}
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
