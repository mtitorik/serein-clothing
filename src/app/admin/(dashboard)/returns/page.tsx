"use client";

import * as React from "react";
import { Eye } from "lucide-react";
import { adminFetch } from "@/lib/admin-client";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { SegmentedTabs } from "@/components/admin/segmented-tabs";
import { SlideOverDrawer } from "@/components/admin/slide-over-drawer";
import { StatusBadge } from "@/components/admin/status-badge";

interface ReturnRequestRow {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  requestType: "return" | "exchange";
  initiatedBy: "customer" | "admin";
  status: "requested" | "approved" | "rejected" | "completed";
  reason: string;
  refundMethod: string | null;
  refundAmount: string | null;
  payoutReference: string | null;
  exchangeOrderId: string | null;
  items: Array<{
    id: string;
    orderItemId: string;
    productTitle?: string;
    variantLabel?: string | null;
    sku?: string | null;
    unitPrice?: string;
    productId?: string | null;
    quantity: number;
    restockItem: boolean;
    exchangeVariantId: string | null;
  }>;
  proofs: Array<{ id: string; mediaType: string; mediaUrl: string }>;
}

interface CatalogVariantOption {
  id: string;
  productId: string;
  productTitle: string;
  sku: string;
  label: string;
  price: string;
  availableQty: number;
  isPreorder?: boolean;
}

type ReturnQueueTab = "all" | "requested" | "approved" | "exchanges" | "resolved";

export default function AdminReturnsPage() {
  const [requests, setRequests] = React.useState<ReturnRequestRow[]>([]);
  const [queueTab, setQueueTab] = React.useState<ReturnQueueTab>("all");
  const [activeReturn, setActiveReturn] = React.useState<ReturnRequestRow | null>(
    null
  );
  const [restockMap, setRestockMap] = React.useState<Record<string, boolean>>({});
  const [exchangeMap, setExchangeMap] = React.useState<Record<string, string>>({});
  const [catalogVariants, setCatalogVariants] = React.useState<CatalogVariantOption[]>([]);
  const [refundMethod, setRefundMethod] = React.useState<
    "store_credit" | "manual_payout"
  >("store_credit");
  const [refundAmount, setRefundAmount] = React.useState("");
  const [payoutRef, setPayoutRef] = React.useState("");
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [resolving, setResolving] = React.useState(false);

  const load = React.useCallback(async () => {
    try {
      const [retRows, prodRows] = await Promise.all([
        adminFetch<ReturnRequestRow[]>("/api/admin/returns"),
        adminFetch<
          Array<{
            id: string;
            title: string;
            variants: Array<{
              id: string;
              sku: string;
              optionValuesJson: Record<string, string>;
              price: string;
              availableQty: number;
              isActive?: boolean;
              isPreorder?: boolean;
            }>;
          }>
        >("/api/admin/catalog/products").catch(() => []),
      ]);
      setRequests(retRows);
      const flat: CatalogVariantOption[] = [];
      for (const p of prodRows) {
        for (const v of p.variants ?? []) {
          if (v.isActive === false) continue;
          const label =
            Object.entries(v.optionValuesJson ?? {})
              .map(([k, val]) => `${k}: ${val}`)
              .join(" / ") || "Default";
          flat.push({
            id: v.id,
            productId: p.id,
            productTitle: p.title,
            sku: v.sku,
            label,
            price: v.price,
            availableQty: v.availableQty,
            isPreorder: v.isPreorder,
          });
        }
      }
      setCatalogVariants(flat);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load returns");
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  function openReviewDrawer(row: ReturnRequestRow) {
    setActiveReturn(row);
    const map: Record<string, boolean> = {};
    const exMap: Record<string, string> = {};
    for (const item of row.items) {
      map[item.id] = item.restockItem;
      exMap[item.id] = item.exchangeVariantId ?? "";
    }
    setRestockMap(map);
    setExchangeMap(exMap);
    setRefundMethod(
      row.refundMethod === "manual_payout" ? "manual_payout" : "store_credit"
    );
    setRefundAmount(row.refundAmount ?? "");
    setPayoutRef(row.payoutReference ?? "");
  }

  async function resolve(
    row: ReturnRequestRow,
    decision: "approved" | "rejected" | "completed"
  ) {
    setError(null);
    setNotice(null);
    setResolving(true);
    try {
      const res = await adminFetch<{ exchangeOrderId?: string | null }>(
        `/api/admin/returns/${row.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            decision,
            restockOverrides: row.items.map((item) => ({
              returnItemId: item.id,
              restockItem: Boolean(restockMap[item.id]),
            })),
            ...(row.requestType === "exchange" && decision !== "rejected"
              ? {
                  exchangeOverrides: row.items.map((item) => ({
                    returnItemId: item.id,
                    exchangeVariantId: exchangeMap[item.id] || null,
                  })),
                }
              : {}),
            ...(decision !== "rejected" && Number(refundAmount) > 0
              ? {
                  refundMethod,
                  refundAmount: Number(refundAmount),
                  payoutReference:
                    refundMethod === "manual_payout" ? payoutRef : null,
                }
              : {}),
          }),
        }
      );
      setNotice(
        res.exchangeOrderId
          ? `Exchange order created and ${row.orderNumber} marked ${decision}.`
          : `Return request for ${row.orderNumber} marked ${decision}.`
      );
      setActiveReturn(null);
      setRefundAmount("");
      setPayoutRef("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Resolution failed");
    } finally {
      setResolving(false);
    }
  }

  const filtered = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return requests.filter((r) => {
      if (q) {
        const hay = `${r.orderNumber} ${r.customerName} ${r.customerPhone}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (queueTab === "requested") return r.status === "requested";
      if (queueTab === "approved") return r.status === "approved";
      if (queueTab === "exchanges") return r.requestType === "exchange";
      if (queueTab === "resolved")
        return r.status === "completed" || r.status === "rejected";
      return true;
    });
  }, [requests, queueTab, searchQuery]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs
        layoutId="returns-queue-tabs"
        value={queueTab}
        onChange={setQueueTab}
        items={[
          { value: "all", label: "All", count: requests.length },
          {
            value: "requested",
            label: "Needs Review",
            count: requests.filter((r) => r.status === "requested").length,
          },
          {
            value: "approved",
            label: "Approved",
            count: requests.filter((r) => r.status === "approved").length,
          },
          {
            value: "exchanges",
            label: "Exchanges",
            count: requests.filter((r) => r.requestType === "exchange").length,
          },
          {
            value: "resolved",
            label: "Completed / Rejected",
            count: requests.filter(
              (r) => r.status === "completed" || r.status === "rejected"
            ).length,
          },
        ]}
        />
        <Input
          placeholder="Search order #, customer, or phone..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full sm:w-64"
        />
      </div>

      {notice ? (
        <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
          {notice}
        </div>
      ) : null}
      {error ? (
        <div className="rounded-2xl border border-rose-500/25 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
          {error}
        </div>
      ) : null}

      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-2xs dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04),0_1px_2px_rgba(0,0,0,0.35)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-border bg-secondary/60 text-[11.5px] font-medium uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Order #</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Proofs</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Review</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-xs text-muted-foreground"
                  >
                    No return or exchange requests in this queue.
                  </td>
                </tr>
              ) : (
                filtered.map((r) => (
                  <tr key={r.id} className="h-[52px] hover:bg-secondary/40">
                    <td className="whitespace-nowrap px-4 py-2.5 font-mono font-semibold text-foreground">
                      {r.orderNumber}
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-foreground">
                        {r.customerName}
                      </p>
                      <p className="font-mono text-[11px] text-muted-foreground">
                        {r.customerPhone}
                      </p>
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge
                        status={r.requestType}
                        label={`${r.requestType} (${r.initiatedBy})`}
                      />
                    </td>
                    <td className="px-4 py-2.5 text-xs tabular-nums text-muted-foreground">
                      {r.proofs.length} file(s)
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        onClick={() => openReviewDrawer(r)}
                      >
                        <Eye className="size-3.5" /> Review &amp; Resolve
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Split-Pane Return Proof Review Drawer */}
      <SlideOverDrawer
        open={Boolean(activeReturn)}
        onClose={() => setActiveReturn(null)}
        size="xl"
        title={
          activeReturn
            ? `${activeReturn.orderNumber} · ${activeReturn.requestType.toUpperCase()}`
            : "Return Review"
        }
        subtitle={
          activeReturn
            ? `${activeReturn.customerName} (${activeReturn.customerPhone})`
            : undefined
        }
        badge={activeReturn ? <StatusBadge status={activeReturn.status} /> : null}
      >
        {activeReturn ? (
          <div className="grid gap-5 lg:grid-cols-2">
            {/* Left Pane: Customer Proof Viewer */}
            <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Customer Reason &amp; Proof Media
                </h3>
                <p className="mt-2 rounded-xl bg-secondary/60 p-3 text-sm text-foreground">
                  {activeReturn.reason}
                </p>
              </div>

              {activeReturn.proofs.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No photo or video proofs attached.
                </p>
              ) : (
                <div className="space-y-3">
                  {activeReturn.proofs.map((p) =>
                    p.mediaType === "video" ? (
                      <video
                        key={p.id}
                        src={p.mediaUrl}
                        controls
                        className="w-full rounded-xl border border-border bg-black"
                      />
                    ) : (
                      <a
                        key={p.id}
                        href={p.mediaUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="block overflow-hidden rounded-xl border border-border"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.mediaUrl}
                          alt="Return proof"
                          className="max-h-64 w-full object-cover transition hover:scale-[1.01]"
                        />
                      </a>
                    )
                  )}
                </div>
              )}
            </div>

            {/* Right Pane: Restock Toggles & Manual Refund Controls */}
            <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Items &amp; Restock Inspection
                </h3>
                {activeReturn.items.map((item) => {
                  const sameProductVariants = item.productId
                    ? catalogVariants.filter((v) => v.productId === item.productId)
                    : [];
                  const otherVariants = item.productId
                    ? catalogVariants.filter((v) => v.productId !== item.productId)
                    : catalogVariants;
                  return (
                    <div
                      key={item.id}
                      className="space-y-2 rounded-xl border border-border bg-secondary/40 px-3.5 py-2.5 text-xs"
                    >
                      <label className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">
                            {item.productTitle ?? "Order Item"}
                            {item.variantLabel ? ` (${item.variantLabel})` : ""}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {item.sku ? `${item.sku} · ` : ""}Qty{" "}
                            <strong className="tabular-nums text-foreground">
                              {item.quantity}
                            </strong>{" "}
                            · Restock to inventory
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          disabled={
                            activeReturn.status === "completed" ||
                            activeReturn.status === "rejected"
                          }
                          checked={Boolean(restockMap[item.id])}
                          onChange={(e) =>
                            setRestockMap({
                              ...restockMap,
                              [item.id]: e.target.checked,
                            })
                          }
                        />
                      </label>

                      {activeReturn.requestType === "exchange" ? (
                        <div className="space-y-1 border-t border-border/60 pt-2">
                          <p className="text-[11px] font-medium text-muted-foreground">
                            Replacement Variant
                          </p>
                          <Select
                            disabled={
                              activeReturn.status === "completed" ||
                              activeReturn.status === "rejected"
                            }
                            value={exchangeMap[item.id] ?? ""}
                            onChange={(e) =>
                              setExchangeMap({
                                ...exchangeMap,
                                [item.id]: e.target.value,
                              })
                            }
                          >
                            <option value="">
                              -- Select replacement size / color --
                            </option>
                            {sameProductVariants.length > 0 ? (
                              <optgroup label="Same Product Variants">
                                {sameProductVariants.map((v) => (
                                  <option key={v.id} value={v.id}>
                                    {v.label} ({v.sku}) · ৳{v.price} · Stock:{" "}
                                    {v.availableQty}
                                  </option>
                                ))}
                              </optgroup>
                            ) : null}
                            {otherVariants.length > 0 ? (
                              <optgroup label="Other Catalog Variants">
                                {otherVariants.map((v) => (
                                  <option key={v.id} value={v.id}>
                                    {v.productTitle} — {v.label} ({v.sku}) · ৳
                                    {v.price} · Stock: {v.availableQty}
                                  </option>
                                ))}
                              </optgroup>
                            ) : null}
                          </Select>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>

              {activeReturn.requestType === "exchange" ? (
                <div className="space-y-2 rounded-xl border border-border bg-secondary/30 p-3.5 text-xs">
                  <h3 className="font-semibold uppercase tracking-wider text-muted-foreground">
                    Exchange Order Summary
                  </h3>
                  {(() => {
                    const returnedVal = activeReturn.items.reduce(
                      (sum, i) =>
                        sum + Number.parseFloat(i.unitPrice ?? "0") * i.quantity,
                      0
                    );
                    const newVal = activeReturn.items.reduce((sum, i) => {
                      const sel = catalogVariants.find(
                        (v) => v.id === exchangeMap[i.id]
                      );
                      return (
                        sum +
                        (sel ? Number.parseFloat(sel.price) * i.quantity : 0)
                      );
                    }, 0);
                    const diff = Math.round((newVal - returnedVal) * 100) / 100;
                    const hasSelection = activeReturn.items.some((i) =>
                      Boolean(exchangeMap[i.id])
                    );
                    return (
                      <div className="space-y-1 text-muted-foreground">
                        <div className="flex justify-between">
                          <span>Returned Item Value:</span>
                          <span className="tabular-nums font-medium text-foreground">
                            ৳{returnedVal.toLocaleString()}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Replacement Value:</span>
                          <span className="tabular-nums font-medium text-foreground">
                            {hasSelection ? `৳${newVal.toLocaleString()}` : "—"}
                          </span>
                        </div>
                        {hasSelection ? (
                          <div className="flex justify-between border-t border-border/60 pt-1 font-medium text-foreground">
                            <span>Price Difference:</span>
                            <span className="tabular-nums">
                              {diff === 0
                                ? "Even Exchange (৳0)"
                                : diff > 0
                                  ? `Customer pays +৳${diff.toLocaleString()} COD`
                                  : `৳${Math.abs(diff).toLocaleString()} lower price`}
                            </span>
                          </div>
                        ) : null}
                        <p className="pt-1 text-[11px]">
                          Approving deducts replacement stock and generates a linked{" "}
                          <span className="font-mono">EXC-</span> order in Orders.
                        </p>
                      </div>
                    );
                  })()}
                </div>
              ) : (
                <div className="space-y-3 border-t border-border pt-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Manual Refund Mode (Zero Auto-Payouts)
                  </h3>
                  <Select
                    disabled={
                      activeReturn.status === "completed" ||
                      activeReturn.status === "rejected"
                    }
                    value={refundMethod}
                    onChange={(e) =>
                      setRefundMethod(
                        e.target.value as "store_credit" | "manual_payout"
                      )
                    }
                  >
                    <option value="store_credit">
                      Store Credit (Phone Wallet)
                    </option>
                    <option value="manual_payout">
                      Manual Payout (bKash / Nagad / Bank Ref)
                    </option>
                  </Select>
                  <Input
                    type="number"
                    step="0.01"
                    disabled={
                      activeReturn.status === "completed" ||
                      activeReturn.status === "rejected"
                    }
                    placeholder="Refund Amount (optional)"
                    value={refundAmount}
                    onChange={(e) => setRefundAmount(e.target.value)}
                  />
                  {refundMethod === "manual_payout" ? (
                    <Input
                      disabled={
                        activeReturn.status === "completed" ||
                        activeReturn.status === "rejected"
                      }
                      placeholder="Transfer Reference ID (e.g. bKash TrxID)"
                      value={payoutRef}
                      onChange={(e) => setPayoutRef(e.target.value)}
                    />
                  ) : null}
                </div>
              )}

              {activeReturn.status === "approved" ? (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-300">
                  <strong>Awaiting Warehouse Return:</strong> Arrange pickup or
                  wait for the parcel. Inspect the item on arrival, toggle{" "}
                  <em>Restock</em> if resellable, then click{" "}
                  <strong>Mark Received</strong> below.
                </div>
              ) : null}

              {activeReturn.status === "requested" ? (
                <div className="space-y-2 pt-2">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      className="flex-1"
                      disabled={resolving}
                      onClick={() => void resolve(activeReturn, "approved")}
                    >
                      {resolving ? "Saving..." : "Approve (Await Warehouse Return)"}
                    </Button>
                    <Button
                      variant="outline"
                      disabled={resolving}
                      onClick={() => void resolve(activeReturn, "rejected")}
                    >
                      Reject
                    </Button>
                  </div>
                  <Button
                    variant="outline"
                    className="w-full"
                    disabled={resolving}
                    onClick={() => void resolve(activeReturn, "completed")}
                  >
                    {activeReturn.requestType === "exchange"
                      ? "Already Received — Create Exchange Order Now"
                      : "Already Received — Complete & Refund Now"}
                  </Button>
                </div>
              ) : activeReturn.status === "approved" ? (
                <div className="flex flex-wrap gap-2 pt-2">
                  <Button
                    className="flex-1"
                    disabled={resolving}
                    onClick={() => void resolve(activeReturn, "completed")}
                  >
                    {resolving
                      ? "Processing..."
                      : activeReturn.requestType === "exchange"
                        ? "Mark Received & Create Exchange Order"
                        : "Mark Received & Complete"}
                  </Button>
                  <Button
                    variant="outline"
                    disabled={resolving}
                    onClick={() => void resolve(activeReturn, "rejected")}
                  >
                    Reject
                  </Button>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  This request has already been resolved ({activeReturn.status}).
                </p>
              )}
            </div>
          </div>
        ) : null}
      </SlideOverDrawer>
    </div>
  );
}
