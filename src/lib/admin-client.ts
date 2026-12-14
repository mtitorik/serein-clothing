"use client";

interface CacheEntry {
  data: unknown;
  expiresAt: number;
}

const adminClientCache = new Map<string, CacheEntry>();
const adminInFlight = new Map<string, Promise<unknown>>();

export function getAdminCacheSnapshot<T>(url: string): T | null {
  const hit = adminClientCache.get(url);
  return hit ? (hit.data as T) : null;
}

export function invalidateAdminCache(prefix?: string): void {
  if (!prefix) {
    adminClientCache.clear();
    return;
  }
  for (const key of adminClientCache.keys()) {
    if (key.startsWith(prefix)) {
      adminClientCache.delete(key);
    }
  }
}

export function getCsrfToken(): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith("admin_csrf="));
  return match ? decodeURIComponent(match.split("=")[1] ?? "") : "";
}

export async function adminFetch<T>(
  url: string,
  options?: RequestInit
): Promise<T> {
  const method = (options?.method ?? "GET").toUpperCase();
  const headers = new Headers(options?.headers);

  if (!headers.has("Content-Type") && !(options?.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const isMutation = ["POST", "PUT", "PATCH", "DELETE"].includes(method);
  if (isMutation) {
    const csrf = getCsrfToken();
    if (csrf) {
      headers.set("x-csrf-token", csrf);
    }
  }

  const res = await fetch(url, {
    ...options,
    method,
    headers,
    credentials: "include",
  });

  const json = (await res.json()) as {
    ok: boolean;
    data?: T;
    error?: {
      message: string;
      code?: string;
      details?: Array<{ path?: string; message?: string }>;
    };
  };

  if (!res.ok || !json.ok) {
    const detailText = Array.isArray(json.error?.details)
      ? json.error.details
          .map((d) =>
            d?.path ? `${d.path}: ${d.message ?? "invalid"}` : d?.message
          )
          .filter(Boolean)
          .join("; ")
      : "";
    const msg = detailText
      ? `${json.error?.message ?? "Validation failed"} — ${detailText}`
      : (json.error?.message ?? `Request failed (${res.status})`);
    throw new Error(msg);
  }

  if (isMutation) {
    adminClientCache.clear();
  }

  return json.data as T;
}

export async function adminGetCached<T>(
  url: string,
  ttlMs = 30_000,
  options?: { forceFresh?: boolean }
): Promise<T> {
  if (!options?.forceFresh) {
    const hit = adminClientCache.get(url);
    if (hit && hit.expiresAt > Date.now()) {
      return hit.data as T;
    }
    const pending = adminInFlight.get(url);
    if (pending) {
      return pending as Promise<T>;
    }
  }

  const reqPromise = adminFetch<T>(url)
    .then((data) => {
      adminClientCache.set(url, {
        data,
        expiresAt: Date.now() + ttlMs,
      });
      return data;
    })
    .finally(() => {
      adminInFlight.delete(url);
    });

  adminInFlight.set(url, reqPromise);
  return reqPromise;
}
