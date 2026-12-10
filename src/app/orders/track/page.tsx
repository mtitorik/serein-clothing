"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { OrderStatusReceipt } from "@/components/orders/OrderStatusReceipt";
import { StorefrontShell } from "@/components/storefront/StorefrontShell";
import type { OrderStatusReceiptData } from "@/modules/orders/receipt-mapper";

const PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_PUBLISHABLE_KEY ?? "pk_dev_headless_storefront_key";

function OrderTrackContent() {
  const searchParams = useSearchParams();
  const initialOrder = searchParams.get("order") ?? "";
  const initialPhone = searchParams.get("phone") ?? "";

  const [orderNumber, setOrderNumber] = React.useState(initialOrder);
  const [phone, setPhone] = React.useState(initialPhone);
  const [receipt, setReceipt] = React.useState<OrderStatusReceiptData | null>(
    null
  );
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const performLookup = React.useCallback(
    async (ord: string, ph: string) => {
      if (!ord.trim() || !ph.trim()) return;
      setLoading(true);
      setError(null);
      try {
        const qs = new URLSearchParams({
          order_number: ord.trim(),
          phone: ph.trim(),
        });
        const res = await fetch(`/api/v1/orders/lookup?${qs.toString()}`, {
          headers: { "x-api-key": PUBLISHABLE_KEY },
        });
        const json = (await res.json()) as {
          ok: boolean;
          data?: OrderStatusReceiptData;
          error?: { message: string };
        };
        if (!res.ok || !json.ok || !json.data) {
          throw new Error(json.error?.message ?? "Order not found");
        }
        setReceipt(json.data);
      } catch (err) {
        setReceipt(null);
        setError(err instanceof Error ? err.message : "Lookup failed");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  React.useEffect(() => {
    if (initialOrder && initialPhone) {
      performLookup(initialOrder, initialPhone);
    }
  }, [initialOrder, initialPhone, performLookup]);

  function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    performLookup(orderNumber, phone);
  }

  return (
    <div className="py-10">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 print:hidden">
        <div className="rounded-2xl border border-[var(--serein-border)] bg-[var(--serein-surface)] p-6 shadow-2xs">
          <div>
            <h1 className="serein-display text-2xl font-medium text-[var(--serein-ink)] sm:text-3xl">
              Track Your Order &amp; Digital Receipt
            </h1>
            <p className="mt-1 text-xs text-[var(--serein-muted)]">
              Enter your order number and phone number to view live Order Journey
              milestones and receipt details.
            </p>
          </div>

          <form
            onSubmit={handleLookup}
            className="mt-5 grid gap-3 sm:grid-cols-3"
          >
            <Input
              id="track-order-number"
              name="orderNumber"
              required
              placeholder="Order # (e.g. ORD-261210-...)"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
            />
            <Input
              id="track-order-phone"
              name="phone"
              required
              placeholder="Phone (e.g. 01712345678)"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <Button type="submit" disabled={loading}>
              <Search className="size-4" />
              {loading ? "Looking up..." : "View Receipt"}
            </Button>
          </form>

          {error ? (
            <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          ) : null}
        </div>
      </div>

      {receipt ? (
        <OrderStatusReceipt data={receipt} mode="customer" />
      ) : null}
    </div>
  );
}

export default function CustomerOrderTrackPage() {
  return (
    <StorefrontShell>
      <React.Suspense fallback={null}>
        <OrderTrackContent />
      </React.Suspense>
    </StorefrontShell>
  );
}
