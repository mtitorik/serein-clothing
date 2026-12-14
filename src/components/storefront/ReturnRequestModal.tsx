"use client";

import * as React from "react";
import {
  CheckCircle2,
  CornerUpLeft,
  ImagePlus,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { apiClient } from "@/lib/api-client";
import type { OrderStatusReceiptData } from "@/modules/orders/receipt-mapper";
import type { ProductListItem } from "@/types/api-contract";
import { useStorefront } from "./StorefrontProvider";

const RETURN_REASONS = [
  "Damaged or Defective",
  "Wrong Item Received",
  "Quality Not as Expected",
  "Doesn't Match Description",
  "Changed My Mind",
  "Other",
] as const;

const EXCHANGE_REASONS = [
  "Too Small — Need Larger Size",
  "Too Large — Need Smaller Size",
  "Prefer Different Color",
  "Received Wrong Size / Color",
  "Minor Defect — Want Replacement",
  "Other",
] as const;

export function ReturnRequestModal({
  open,
  onClose,
  receipt,
  onSubmitted,
}: {
  open: boolean;
  onClose: () => void;
  receipt: OrderStatusReceiptData;
  onSubmitted: () => void;
}) {
  const { customer, setCustomerSession, currencySymbol } = useStorefront();

  // Phone OTP verification state if not signed in as this customer
  const [otpPhone, setOtpPhone] = React.useState(receipt.customerPhone);
  const [otpCode, setOtpCode] = React.useState("");
  const [otpSent, setOtpSent] = React.useState(false);
  const [otpBusy, setOtpBusy] = React.useState(false);

  // Return form state
  const [requestType, setRequestType] = React.useState<"return" | "exchange">("return");
  const [selectedQty, setSelectedQty] = React.useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    if (receipt.items[0]) {
      initial[receipt.items[0].id] = 1;
    }
    return initial;
  });
  const [reasonCategory, setReasonCategory] = React.useState<string>(RETURN_REASONS[0]);
  const [reasonNotes, setReasonNotes] = React.useState("");
  const [exchangeVariantMap, setExchangeVariantMap] = React.useState<
    Record<string, string>
  >({});
  const [catalogProducts, setCatalogProducts] = React.useState<ProductListItem[]>([]);
  const [proofs, setProofs] = React.useState<
    Array<{ mediaType: "image" | "video"; mediaUrl: string; fileSizeBytes: number }>
  >([]);
  const [uploadingProof, setUploadingProof] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [submittedId, setSubmittedId] = React.useState<string | null>(null);

  React.useEffect(() => {
    setOtpPhone(receipt.customerPhone);
  }, [receipt.customerPhone]);

  React.useEffect(() => {
    if (!open || requestType !== "exchange" || catalogProducts.length > 0) {
      return;
    }
    apiClient
      .getProducts({ limit: 100 })
      .then((res) => setCatalogProducts(res.items))
      .catch(() => undefined);
  }, [open, requestType, catalogProducts.length]);

  if (!open) return null;

  const isPhoneAuthorized = Boolean(
    customer &&
      (customer.phone === receipt.customerPhone ||
        customer.phone.replace(/\D/g, "").slice(-10) ===
          receipt.customerPhone.replace(/\D/g, "").slice(-10))
  );

  function toggleItem(itemId: string, maxQty: number) {
    setSelectedQty((prev) => {
      const next = { ...prev };
      if (next[itemId]) {
        delete next[itemId];
      } else {
        next[itemId] = Math.min(1, maxQty);
      }
      return next;
    });
  }

  function updateQty(itemId: string, qty: number, maxQty: number) {
    setSelectedQty((prev) => ({
      ...prev,
      [itemId]: Math.max(1, Math.min(maxQty, qty)),
    }));
  }

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setOtpBusy(true);
    setError(null);
    try {
      await apiClient.requestOtp(otpPhone.trim(), "login");
      setOtpSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send OTP");
    } finally {
      setOtpBusy(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setOtpBusy(true);
    setError(null);
    try {
      const auth = await apiClient.verifyOtp(otpPhone.trim(), otpCode.trim());
      await setCustomerSession(auth.token, auth.customer);
      setOtpSent(false);
      setOtpCode("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid OTP code");
    } finally {
      setOtpBusy(false);
    }
  }

  async function handleProofUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingProof(true);
    setError(null);
    try {
      const uploaded = await apiClient.uploadReturnProof(file);
      setProofs((prev) => [
        ...prev,
        {
          mediaType: uploaded.mediaType,
          mediaUrl: uploaded.url,
          fileSizeBytes: uploaded.sizeBytes,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload proof");
    } finally {
      setUploadingProof(false);
      e.target.value = "";
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!receipt.orderId) {
      setError("Order reference is missing. Please reload the receipt.");
      return;
    }
    const items = Object.entries(selectedQty)
      .filter(([, qty]) => qty > 0)
      .map(([orderItemId, quantity]) => ({
        orderItemId,
        quantity,
        restockItem: false,
        ...(requestType === "exchange" && exchangeVariantMap[orderItemId]
          ? { exchangeVariantId: exchangeVariantMap[orderItemId] }
          : {}),
      }));

    if (items.length === 0) {
      setError("Please select at least one item to return or exchange.");
      return;
    }

    const fullReason = reasonNotes.trim()
      ? `${reasonCategory}: ${reasonNotes.trim()}`
      : reasonCategory;

    setSubmitting(true);
    setError(null);
    try {
      const res = await apiClient.submitReturnRequest({
        orderId: receipt.orderId,
        requestType,
        reason: fullReason,
        items,
        proofs,
      });
      setSubmittedId(res.id);
      onSubmitted();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit return request");
    } finally {
      setSubmitting(false);
    }
  }

  const activeReasons =
    requestType === "exchange" ? EXCHANGE_REASONS : RETURN_REASONS;

  function handleRequestTypeChange(nextType: "return" | "exchange") {
    setRequestType(nextType);
    const nextList =
      nextType === "exchange" ? EXCHANGE_REASONS : RETURN_REASONS;
    setReasonCategory(nextList[0]);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-xs"
        onClick={onClose}
      />
      <div className="relative z-10 flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[var(--serein-border)] bg-[var(--serein-surface)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--serein-border)] px-6 py-4">
          <div className="flex items-center gap-2">
            <CornerUpLeft className="h-4 w-4 text-[var(--serein-terracotta)]" />
            <div>
              <h2 className="serein-display text-xl font-medium text-[var(--serein-ink)]">
                Return or Exchange
              </h2>
              <p className="font-mono text-[11px] text-[var(--serein-muted)]">
                {receipt.orderNumber}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close return modal"
            className="rounded-full p-1.5 text-[var(--serein-muted)] hover:bg-[var(--serein-card)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {error ? (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {error}
            </div>
          ) : null}

          {submittedId ? (
            <div className="space-y-4 py-4 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
              <h3 className="serein-display text-2xl font-medium text-[var(--serein-ink)]">
                Request Submitted
              </h3>
              <p className="text-xs leading-relaxed text-[var(--serein-muted)]">
                Your {requestType} request has been received by our team. You can track its
                approval and refund/exchange status right on this receipt.
              </p>
              <p className="font-mono text-[11px] text-[var(--serein-muted)]">
                Reference: {submittedId.slice(0, 8).toUpperCase()}
              </p>
              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-full bg-[var(--serein-ink)] py-3 text-xs font-semibold tracking-wider text-[var(--serein-bg)] uppercase"
              >
                Done
              </button>
            </div>
          ) : !isPhoneAuthorized ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-[var(--serein-border)] bg-[var(--serein-card)]/60 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--serein-ink)]">
                  <ShieldCheck className="h-4 w-4 text-[var(--serein-terracotta)]" />
                  Verify Phone to Continue
                </div>
                <p className="mt-1 text-xs text-[var(--serein-muted)]">
                  For your security, please verify the phone number used on this order (
                  <span className="font-mono">{receipt.customerPhone}</span>) via OTP before
                  submitting a return.
                </p>
              </div>

              {!otpSent ? (
                <form onSubmit={handleSendOtp} className="space-y-3">
                  <input
                    required
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={otpPhone}
                    onChange={(e) => setOtpPhone(e.target.value)}
                    placeholder="Order phone number"
                    className="w-full rounded-lg border border-[var(--serein-border)] bg-[var(--serein-bg)] px-3 py-2.5 text-base outline-none sm:text-sm"
                  />
                  <button
                    type="submit"
                    disabled={otpBusy}
                    className="w-full rounded-full bg-[var(--serein-ink)] py-3 text-xs font-semibold tracking-wider text-[var(--serein-bg)] uppercase disabled:opacity-50"
                  >
                    {otpBusy ? "Sending Code..." : "Send Verification OTP"}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-3">
                  <input
                    required
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="Enter OTP code"
                    className="w-full rounded-lg border border-[var(--serein-border)] bg-[var(--serein-bg)] px-3 py-2.5 text-base outline-none sm:text-sm"
                  />
                  <button
                    type="submit"
                    disabled={otpBusy}
                    className="w-full rounded-full bg-[var(--serein-ink)] py-3 text-xs font-semibold tracking-wider text-[var(--serein-bg)] uppercase disabled:opacity-50"
                  >
                    {otpBusy ? "Verifying..." : "Verify & Continue"}
                  </button>
                </form>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* 1. Request Type */}
              <div>
                <p className="mb-2 text-[11px] font-semibold tracking-wider text-[var(--serein-muted)] uppercase">
                  1. Resolution Type
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {(
                    [
                      { id: "return", label: "Return (Refund / Credit)" },
                      { id: "exchange", label: "Exchange (Size / Color)" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleRequestTypeChange(opt.id)}
                      className={`rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors ${
                        requestType === opt.id
                          ? "border-[var(--serein-ink)] bg-[var(--serein-ink)] text-[var(--serein-bg)]"
                          : "border-[var(--serein-border)] bg-[var(--serein-bg)] text-[var(--serein-ink)] hover:border-[var(--serein-ink)]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. Select Items */}
              <div>
                <p className="mb-2 text-[11px] font-semibold tracking-wider text-[var(--serein-muted)] uppercase">
                  2. Select Item(s)
                </p>
                <div className="space-y-2">
                  {receipt.items.map((item) => {
                    const checked = Boolean(selectedQty[item.id]);
                    const qty = selectedQty[item.id] ?? 1;
                    const matchedProduct = catalogProducts.find(
                      (p) => p.title.toLowerCase() === item.title.toLowerCase()
                    );
                    const replacementVariants = (matchedProduct?.variants ?? []).filter(
                      (v) => v.availableQty > 0 || v.isPreorder
                    );
                    return (
                      <div
                        key={item.id}
                        className={`space-y-2 rounded-xl border p-3 transition-colors ${
                          checked
                            ? "border-[var(--serein-ink)] bg-[var(--serein-card)]/50"
                            : "border-[var(--serein-border)] bg-[var(--serein-bg)]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <label className="flex flex-1 cursor-pointer items-center gap-3">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleItem(item.id, item.quantity)}
                              className="h-4 w-4 accent-[var(--serein-ink)]"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-medium text-[var(--serein-ink)]">
                                {item.title}
                              </p>
                              <p className="text-[11px] text-[var(--serein-muted)]">
                                {item.variantLabel ?? "Standard"} · {currencySymbol}
                                {item.unitPrice.toLocaleString()}
                              </p>
                            </div>
                          </label>
                          {checked && item.quantity > 1 ? (
                            <select
                              value={qty}
                              onChange={(e) =>
                                updateQty(item.id, Number(e.target.value), item.quantity)
                              }
                              className="rounded-lg border border-[var(--serein-border)] bg-[var(--serein-surface)] px-2 py-1 text-xs"
                            >
                              {Array.from({ length: item.quantity }).map((_, idx) => (
                                <option key={idx + 1} value={idx + 1}>
                                  Qty: {idx + 1}
                                </option>
                              ))}
                            </select>
                          ) : null}
                        </div>
                        {checked &&
                        requestType === "exchange" &&
                        replacementVariants.length > 0 ? (
                          <div className="border-t border-[var(--serein-border)]/70 pt-2">
                            <select
                              value={exchangeVariantMap[item.id] ?? ""}
                              onChange={(e) =>
                                setExchangeVariantMap((prev) => ({
                                  ...prev,
                                  [item.id]: e.target.value,
                                }))
                              }
                              className="w-full rounded-lg border border-[var(--serein-border)] bg-[var(--serein-surface)] px-2.5 py-1.5 text-xs outline-none"
                            >
                              <option value="">
                                Preferred replacement size/color (optional — or let team confirm)
                              </option>
                              {replacementVariants.map((v) => {
                                const label = Object.values(v.optionValues ?? {}).join(" / ") || v.sku;
                                return (
                                  <option key={v.id} value={v.id}>
                                    {label} · {currencySymbol}
                                    {Number.parseFloat(v.price).toLocaleString()}
                                  </option>
                                );
                              })}
                            </select>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 3. Reason */}
              <div>
                <p className="mb-2 text-[11px] font-semibold tracking-wider text-[var(--serein-muted)] uppercase">
                  3. {requestType === "exchange" ? "Exchange Reason" : "Return Reason"}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {activeReasons.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setReasonCategory(r)}
                      className={`rounded-full border px-3 py-1 text-[11px] font-medium transition-colors ${
                        reasonCategory === r
                          ? "border-[var(--serein-ink)] bg-[var(--serein-ink)] text-[var(--serein-bg)]"
                          : "border-[var(--serein-border)] bg-[var(--serein-bg)] text-[var(--serein-muted)] hover:text-[var(--serein-ink)]"
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={3}
                  value={reasonNotes}
                  onChange={(e) => setReasonNotes(e.target.value)}
                  placeholder={
                    requestType === "exchange"
                      ? "Tell us the preferred size or color for exchange, and any fit notes..."
                      : "Additional details (optional)..."
                  }
                  className="mt-2.5 w-full rounded-xl border border-[var(--serein-border)] bg-[var(--serein-bg)] px-3 py-2 text-xs outline-none placeholder:text-[var(--serein-muted)]"
                />
              </div>

              {/* 4. Optional Proof Upload */}
              <div>
                <p className="mb-2 text-[11px] font-semibold tracking-wider text-[var(--serein-muted)] uppercase">
                  4. Photo / Video Proof (Optional)
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {proofs.map((p, idx) => (
                    <div
                      key={`${p.mediaUrl}-${idx}`}
                      className="relative flex items-center gap-1.5 rounded-lg border border-[var(--serein-border)] bg-[var(--serein-card)] px-2.5 py-1.5 text-[11px]"
                    >
                      <span className="capitalize">{p.mediaType}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setProofs((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label="Remove proof"
                        className="text-[var(--serein-muted)] hover:text-red-600"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                  {proofs.length < 4 ? (
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-[var(--serein-border)] px-3 py-2 text-xs text-[var(--serein-muted)] hover:border-[var(--serein-ink)] hover:text-[var(--serein-ink)]">
                      <ImagePlus className="h-3.5 w-3.5" />
                      {uploadingProof ? "Uploading..." : "Add Photo / Video"}
                      <input
                        type="file"
                        accept="image/*,video/*"
                        disabled={uploadingProof}
                        onChange={handleProofUpload}
                        className="hidden"
                      />
                    </label>
                  ) : null}
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-full bg-[var(--serein-ink)] py-3 text-xs font-semibold tracking-wider text-[var(--serein-bg)] uppercase transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {submitting
                  ? "Submitting Request..."
                  : `Submit ${requestType === "exchange" ? "Exchange" : "Return"} Request`}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
