"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CreditCard, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { OrderStatusReceipt } from "@/components/orders/OrderStatusReceipt";
import { ReturnRequestModal } from "@/components/storefront/ReturnRequestModal";
import { StorefrontShell } from "@/components/storefront/StorefrontShell";
import { useStorefront } from "@/components/storefront/StorefrontProvider";
import {
  apiClient,
  getRecentOrders,
  type RecentOrderEntry,
} from "@/lib/api-client";
import type { OrderStatusReceiptData } from "@/modules/orders/receipt-mapper";

const PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_PUBLISHABLE_KEY ?? "pk_dev_headless_storefront_key";

function OrderTrackContent() {
  const searchParams = useSearchParams();
  const { customer, currencySymbol } = useStorefront();
  const initialOrder = searchParams.get("order") ?? "";
  const initialPhone = searchParams.get("phone") ?? "";

  const [orderNumber, setOrderNumber] = React.useState(initialOrder);
  const [phone, setPhone] = React.useState(initialPhone);
  const [receipt, setReceipt] = React.useState<OrderStatusReceiptData | null>(
    null
  );
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [recentOrders, setRecentOrders] = React.useState<RecentOrderEntry[]>(
    []
  );
  const [gateway, setGateway] = React.useState<
    "bkash" | "nagad" | "card" | "sslcommerz"
  >("bkash");
  const [paying, setPaying] = React.useState(false);
  const [cancelling, setCancelling] = React.useState(false);
  const [returnModalOpen, setReturnModalOpen] = React.useState(false);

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
    setRecentOrders(getRecentOrders());
  }, []);

  React.useEffect(() => {
    if (!customer) return;
    apiClient
      .getMyOrders()
      .then((list) => {
        if (list.length === 0) return;
        const mapped: RecentOrderEntry[] = list.slice(0, 5).map((o) => ({
          orderNumber: o.orderNumber,
          phone: customer.phone,
          totalAmount: o.totalAmount,
          createdAt: o.createdAt,
        }));
        setRecentOrders(mapped);
      })
      .catch(() => undefined);
  }, [customer]);

  React.useEffect(() => {
    if (initialOrder && initialPhone) {
      performLookup(initialOrder, initialPhone);
    }
  }, [initialOrder, initialPhone, performLookup]);

  function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    performLookup(orderNumber, phone);
  }

  async function handleCompletePayment() {
    if (!receipt) return;
    const isFullOnline = receipt.orderStatus === "pending";
    setPaying(true);
    setError(null);
    try {
      await apiClient.payOrder({
        orderNumber: receipt.orderNumber,
        phone: receipt.customerPhone,
        paymentType: isFullOnline ? "full_online" : "delivery_fee",
        gateway,
      });
      await performLookup(receipt.orderNumber, receipt.customerPhone);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment failed");
    } finally {
      setPaying(false);
    }
  }

  const needsPayment =
    receipt &&
    (receipt.orderStatus === "pending_delivery_fee" ||
      receipt.orderStatus === "pending");

  const dueNow = receipt
    ? receipt.orderStatus === "pending"
      ? receipt.amountDue > 0
        ? receipt.amountDue
        : receipt.totalAmount
      : receipt.shippingFee
    : 0;

  return (
    <div className="py-10">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 print:hidden">
        <div className="rounded-2xl border border-[var(--serein-border)] bg-[var(--serein-surface)] p-6 shadow-2xs">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="serein-display text-2xl font-medium text-[var(--serein-ink)] sm:text-3xl">
                Track Your Order &amp; Digital Receipt
              </h1>
              <p className="mt-1 text-xs text-[var(--serein-muted)]">
                Enter your order number and phone number to view live Order
                Journey milestones, pay pending fees, and download receipts.
              </p>
            </div>
            <Link
              href="/account"
              className="text-xs font-medium text-[var(--serein-terracotta)] underline underline-offset-4"
            >
              Forgot order #? View orders by Phone OTP
            </Link>
          </div>

          <form
            onSubmit={handleLookup}
            className="mt-5 grid gap-3 sm:grid-cols-3"
          >
            <Input
              id="track-order-number"
              name="orderNumber"
              required
              placeholder="Order # (e.g. ORD-261211-...)"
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

          {recentOrders.length > 0 ? (
            <div className="mt-4 border-t border-[var(--serein-border)] pt-4">
              <p className="text-[11px] font-semibold tracking-wider text-[var(--serein-muted)] uppercase">
                Your Recent Orders
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {recentOrders.map((ro) => (
                  <button
                    key={ro.orderNumber}
                    type="button"
                    onClick={() => {
                      setOrderNumber(ro.orderNumber);
                      setPhone(ro.phone);
                      void performLookup(ro.orderNumber, ro.phone);
                    }}
                    className="serein-tabular inline-flex items-center gap-2 rounded-full border border-[var(--serein-border)] bg-[var(--serein-bg)] px-3.5 py-1.5 text-xs font-medium text-[var(--serein-ink)] transition-colors hover:border-[var(--serein-ink)]"
                  >
                    <span className="font-mono">{ro.orderNumber}</span>
                    <span className="text-[var(--serein-muted)]">
                      {currencySymbol}
                      {Number.parseFloat(ro.totalAmount).toLocaleString()}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {error ? (
            <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          ) : null}
        </div>

        {needsPayment ? (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--serein-terracotta)]/40 bg-[var(--serein-card)] p-5">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--serein-terracotta)]/12 text-[var(--serein-terracotta)]">
                <CreditCard className="size-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--serein-ink)]">
                  {receipt.orderStatus === "pending_delivery_fee"
                    ? "Delivery Fee Prepayment Required"
                    : "Online Payment Pending"}
                </p>
                <p className="serein-tabular mt-0.5 text-xs text-[var(--serein-muted)]">
                  Complete your{" "}
                  <strong className="text-[var(--serein-ink)]">
                    {currencySymbol}
                    {dueNow.toLocaleString()}
                  </strong>{" "}
                  payment to confirm order{" "}
                  <span className="font-mono">{receipt.orderNumber}</span>.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: "bkash", label: "bKash" },
                  { id: "nagad", label: "Nagad" },
                  { id: "card", label: "Card" },
                ] as const
              ).map((gw) => (
                <button
                  key={gw.id}
                  type="button"
                  onClick={() => setGateway(gw.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                    gateway === gw.id
                      ? "border-[var(--serein-ink)] bg-[var(--serein-ink)] text-[var(--serein-bg)]"
                      : "border-[var(--serein-border)] bg-[var(--serein-surface)] text-[var(--serein-ink)]"
                  }`}
                >
                  {gw.label}
                </button>
              ))}
              <button
                type="button"
                disabled={paying || cancelling}
                onClick={handleCompletePayment}
                className="rounded-full bg-[var(--serein-terracotta)] px-5 py-2 text-xs font-semibold tracking-wider text-white uppercase transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {paying
                  ? "Processing..."
                  : `Pay ${currencySymbol}${dueNow.toLocaleString()} Now`}
              </button>
              <button
                type="button"
                disabled={paying || cancelling}
                onClick={async () => {
                  if (!receipt) return;
                  if (
                    !window.confirm(
                      `Cancel order ${receipt.orderNumber}? Any used wallet credit or coins will be refunded.`
                    )
                  ) {
                    return;
                  }
                  setCancelling(true);
                  setError(null);
                  try {
                    await apiClient.cancelOrder({
                      orderNumber: receipt.orderNumber,
                      phone: receipt.customerPhone,
                    });
                    await performLookup(
                      receipt.orderNumber,
                      receipt.customerPhone
                    );
                  } catch (err) {
                    setError(
                      err instanceof Error
                        ? err.message
                        : "Could not cancel order."
                    );
                  } finally {
                    setCancelling(false);
                  }
                }}
                className="rounded-full border border-[var(--serein-border)] px-4 py-2 text-xs font-medium text-[var(--serein-muted)] transition-colors hover:border-red-400 hover:text-red-700 disabled:opacity-50"
              >
                {cancelling ? "Cancelling..." : "Cancel Order"}
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {receipt ? (
        <>
          <OrderStatusReceipt
            data={receipt}
            mode="customer"
            onRequestReturn={() => setReturnModalOpen(true)}
          />
          <ReturnRequestModal
            open={returnModalOpen}
            onClose={() => setReturnModalOpen(false)}
            receipt={receipt}
            onSubmitted={() => {
              void performLookup(receipt.orderNumber, receipt.customerPhone);
            }}
          />
        </>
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
