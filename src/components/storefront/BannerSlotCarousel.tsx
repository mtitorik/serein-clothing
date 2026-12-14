"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { getBannersForSlot, type BannerSlotKey } from "@/lib/banner-slots";
import { useStorefront } from "./StorefrontProvider";

interface BannerSlotCarouselProps {
  slotKey: BannerSlotKey;
  variant?: "wide" | "spotlight" | "compact";
  className?: string;
}

export function BannerSlotCarousel({
  slotKey,
  variant = "wide",
  className = "",
}: BannerSlotCarouselProps) {
  const { cms } = useStorefront();
  const slotBanners = React.useMemo(
    () => getBannersForSlot(cms?.banners, slotKey),
    [cms?.banners, slotKey]
  );

  const [index, setIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const touchStartX = React.useRef<number | null>(null);

  const count = slotBanners.length;
  const safeIndex = count > 0 ? index % count : 0;

  React.useEffect(() => {
    setIndex(0);
  }, [count, slotKey]);

  React.useEffect(() => {
    if (count <= 1 || paused) return;
    const id = setInterval(() => {
      setIndex((prev) => (prev + 1) % count);
    }, 5500);
    return () => clearInterval(id);
  }, [count, paused]);

  if (count === 0) return null;

  const goPrev = () => setIndex((prev) => (prev - 1 + count) % count);
  const goNext = () => setIndex((prev) => (prev + 1) % count);

  return (
    <div
      className={`relative overflow-hidden rounded-3xl border border-[var(--serein-border)] bg-[var(--serein-card)] ${className}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null || count <= 1) return;
        const deltaX = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
        if (Math.abs(deltaX) > 40) {
          if (deltaX < 0) goNext();
          else goPrev();
        }
        touchStartX.current = null;
      }}
    >
      <div
        className="flex transition-transform duration-500 ease-out"
        style={{ transform: `translateX(-${safeIndex * 100}%)` }}
      >
        {slotBanners.map((banner) => {
          const href = banner.targetUrl?.trim() || "/collections/all";

          if (variant === "spotlight") {
            return (
              <Link
                key={banner.id}
                href={href}
                className="group block w-full shrink-0"
              >
                <div className="grid items-center lg:grid-cols-2">
                  <div className="p-8 sm:p-12 lg:p-16">
                    <h2 className="serein-display text-3xl font-medium text-[var(--serein-ink)] sm:text-4xl">
                      {banner.title}
                    </h2>
                    <span className="mt-5 inline-flex items-center gap-2 text-xs font-semibold tracking-[0.12em] text-[var(--serein-ink)] uppercase">
                      Discover Story <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                  <div className="aspect-[16/10] w-full overflow-hidden">
                    <img
                      src={banner.imageUrl}
                      alt={banner.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                </div>
              </Link>
            );
          }

          const heightClass =
            variant === "compact"
              ? "h-[160px] sm:h-[210px] lg:h-[240px]"
              : "h-[200px] sm:h-[280px] lg:h-[340px]";

          return (
            <Link
              key={banner.id}
              href={href}
              className={`group relative block w-full shrink-0 overflow-hidden ${heightClass}`}
            >
              <img
                src={banner.imageUrl}
                alt={banner.title}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent" />
              <div className="absolute right-6 bottom-6 left-6 flex flex-wrap items-end justify-between gap-3 sm:right-10 sm:bottom-8 sm:left-10">
                <h2 className="serein-display max-w-2xl text-2xl font-medium text-white drop-shadow-xs sm:text-3xl lg:text-4xl">
                  {banner.title}
                </h2>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-4 py-2 text-[11px] font-semibold tracking-[0.12em] text-zinc-900 uppercase transition-colors group-hover:bg-white">
                  Explore <ArrowRight className="h-3 w-3" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      {count > 1 ? (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              goPrev();
            }}
            aria-label="Previous banner"
            className="absolute top-1/2 left-3 z-10 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[var(--serein-border)] bg-[var(--serein-bg)]/90 text-[var(--serein-ink)] shadow-sm backdrop-blur-xs transition-colors hover:bg-[var(--serein-bg)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              goNext();
            }}
            aria-label="Next banner"
            className="absolute top-1/2 right-3 z-10 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[var(--serein-border)] bg-[var(--serein-bg)]/90 text-[var(--serein-ink)] shadow-sm backdrop-blur-xs transition-colors hover:bg-[var(--serein-bg)]"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/30 px-2.5 py-1 backdrop-blur-xs">
            {slotBanners.map((b, i) => (
              <button
                key={b.id}
                type="button"
                aria-label={`Banner ${i + 1}`}
                onClick={(e) => {
                  e.preventDefault();
                  setIndex(i);
                }}
                className={`h-1.5 cursor-pointer rounded-full transition-all ${
                  i === safeIndex ? "w-5 bg-white" : "w-1.5 bg-white/55"
                }`}
              />
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
