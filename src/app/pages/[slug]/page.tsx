"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { StorefrontShell } from "@/components/storefront/StorefrontShell";
import { apiClient } from "@/lib/api-client";
import type { StaticPage } from "@/types/api-contract";

function StaticCmsContent() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const [page, setPage] = React.useState<StaticPage | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    apiClient
      .getStaticPage(slug)
      .then((res) => {
        if (active) setPage(res);
      })
      .catch(() => {
        if (active) setPage(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <div className="h-10 w-64 animate-pulse rounded bg-[var(--serein-card)]" />
        <div className="mt-6 h-48 animate-pulse rounded-2xl bg-[var(--serein-card)]" />
      </div>
    );
  }

  if (!page) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="serein-display text-3xl font-medium">Page Not Found</h1>
        <p className="mt-2 text-sm text-[var(--serein-muted)]">
          This page is not available yet.
        </p>
      </div>
    );
  }

  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <h1 className="serein-display text-4xl font-medium text-[var(--serein-ink)]">
        {page.title}
      </h1>
      <div
        className="prose prose-stone mt-8 max-w-none text-sm leading-relaxed text-[var(--serein-muted)]"
        dangerouslySetInnerHTML={{ __html: page.contentHtml }}
      />
    </article>
  );
}

export default function CmsStaticPage() {
  return (
    <StorefrontShell>
      <StaticCmsContent />
    </StorefrontShell>
  );
}
