import "./admin-theme.css";

export default function AdminLoading() {
  return (
    <div className="admin-theme flex min-h-screen bg-background text-foreground">
      {/* Sidebar skeleton */}
      <aside className="hidden w-60 shrink-0 border-r border-border bg-card/60 p-4 md:block">
        <div className="flex items-center gap-2.5 pb-6">
          <div className="size-7 animate-pulse rounded-lg bg-muted" />
          <div className="space-y-1.5">
            <div className="h-3.5 w-28 animate-pulse rounded bg-muted" />
            <div className="h-2.5 w-20 animate-pulse rounded bg-muted/70" />
          </div>
        </div>
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-8 w-full animate-pulse rounded-lg bg-muted/60"
            />
          ))}
        </div>
      </aside>

      {/* Main content skeleton */}
      <div className="flex flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-border bg-card/40 px-6">
          <div className="h-4 w-36 animate-pulse rounded bg-muted" />
          <div className="h-8 w-24 animate-pulse rounded-lg bg-muted/70" />
        </header>
        <main className="flex-1 space-y-6 p-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-2xl border border-border bg-card"
              />
            ))}
          </div>
          <div className="h-80 animate-pulse rounded-2xl border border-border bg-card" />
        </main>
      </div>
    </div>
  );
}
