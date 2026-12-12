import { StorefrontShell } from "@/components/storefront/StorefrontShell";

export default function HomeLoading() {
  return (
    <StorefrontShell>
      <div className="pb-20">
        {/* Hero Skeleton */}
        <section className="mx-auto max-w-[1440px] px-4 pt-6 sm:px-6 lg:px-12 lg:pt-8">
          <div className="grid overflow-hidden rounded-3xl border border-[var(--serein-border)] bg-[var(--serein-card)] lg:h-[540px] lg:grid-cols-12">
            <div className="flex flex-col justify-between p-8 sm:p-12 lg:col-span-5 lg:p-14">
              <div className="h-6 w-28 animate-pulse rounded-full bg-[var(--serein-border)]/70" />
              <div className="my-8 space-y-4 lg:my-0">
                <div className="h-12 w-4/5 animate-pulse rounded-xl bg-[var(--serein-border)]/70" />
                <div className="h-12 w-3/5 animate-pulse rounded-xl bg-[var(--serein-border)]/70" />
                <div className="h-4 w-full animate-pulse rounded bg-[var(--serein-border)]/60" />
                <div className="h-4 w-5/6 animate-pulse rounded bg-[var(--serein-border)]/60" />
              </div>
              <div className="h-11 w-40 animate-pulse rounded-full bg-[var(--serein-border)]/80" />
            </div>
            <div className="h-[340px] animate-pulse bg-[var(--serein-border)]/40 sm:h-[440px] lg:col-span-7 lg:h-[540px]" />
          </div>
        </section>

        {/* Collections Skeleton */}
        <section className="mx-auto mt-14 max-w-[1440px] px-4 sm:px-6 lg:mt-20 lg:px-12">
          <div className="h-9 w-56 animate-pulse rounded-lg bg-[var(--serein-card)]" />
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="aspect-[4/5] animate-pulse rounded-2xl bg-[var(--serein-card)]"
              />
            ))}
          </div>
        </section>

        {/* Products Skeleton */}
        <section className="mx-auto mt-14 max-w-[1440px] px-4 sm:px-6 lg:mt-20 lg:px-12">
          <div className="h-9 w-64 animate-pulse rounded-lg bg-[var(--serein-card)]" />
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 lg:gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <div className="aspect-[3/4] animate-pulse rounded-xl bg-[var(--serein-card)]" />
                <div className="h-4 w-3/4 animate-pulse rounded bg-[var(--serein-card)]" />
                <div className="h-4 w-1/3 animate-pulse rounded bg-[var(--serein-card)]" />
              </div>
            ))}
          </div>
        </section>
      </div>
    </StorefrontShell>
  );
}
