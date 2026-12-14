"use client";

import * as React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Copy,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  apiClient,
  getOrCreateSessionToken,
  saveRecentOrder,
} from "@/lib/api-client";
import type {
  ShippingQuote,
  ShippingZone,
  SubmitCheckoutResponse,
  WalletSummary,
} from "@/types/api-contract";
import { useStorefront } from "./StorefrontProvider";

export function CheckoutDrawer() {
  const {
    cart,
    cms,
    customer,
    checkoutOpen,
    setCheckoutOpen,
    currencySymbol,
    refreshCart,
    setCustomerSession,
  } = useStorefront();

  const [checkoutSessionId, setCheckoutSessionId] = React.useState("");
  const [expiresAt, setExpiresAt] = React.useState<Date | null>(null);
  const [secondsLeft, setSecondsLeft] = React.useState<number>(0);

  const [customerName, setCustomerName] = React.useState("");
  const [customerPhone, setCustomerPhone] = React.useState("");
  const [addressLine, setAddressLine] = React.useState("");
  const [city, setCity] = React.useState("");
  const [area, setArea] = React.useState("");
  const [notes, setNotes] = React.useState("");

  const [zones, setZones] = React.useState<ShippingZone[]>([]);
  const [zonesLoading, setZonesLoading] = React.useState(false);
  const [selectedZoneId, setSelectedZoneId] = React.useState("");
  const [shippingQuote, setShippingQuote] = React.useState<ShippingQuote | null>(
    null
  );
  const [paymentMethod, setPaymentMethod] = React.useState<
    "cod" | "online" | "hybrid"
  >("cod");

  // Background Wallet Lookup & OTP state
  const [otpRequested, setOtpRequested] = React.useState(false);
  const [otpCode, setOtpCode] = React.useState("");
  const [otpBusy, setOtpBusy] = React.useState(false);
  const [wallet, setWallet] = React.useState<{
    phone: string;
    creditBalance: number;
    coinBalance: number;
    coinValueInCurrency: number;
    coinRedemptionValue: number;
  } | null>(null);
  const [useCredit, setUseCredit] = React.useState(false);
  const [useCoins, setUseCoins] = React.useState(false);
  const [couponCode, setCouponCode] = React.useState("");
  const [appliedCoupon, setAppliedCoupon] = React.useState<{
    couponCode: string | null;
    discountAmount: number;
    freeShipping: boolean;
    vatRatePct: number;
    exclusiveVat: number;
  }>({
    couponCode: null,
    discountAmount: 0,
    freeShipping: false,
    vatRatePct: 0,
    exclusiveVat: 0,
  });
  const [couponBusy, setCouponBusy] = React.useState(false);
  const [couponError, setCouponError] = React.useState<string | null>(null);

  const [submitting, setSubmitting] = React.useState(false);
  const [paying, setPaying] = React.useState(false);
  const [paymentGateway, setPaymentGateway] = React.useState<
    "bkash" | "nagad" | "card" | "sslcommerz"
  >("bkash");
  const [paymentCompleted, setPaymentCompleted] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [orderResult, setOrderResult] =
    React.useState<SubmitCheckoutResponse | null>(null);
  const [copied, setCopied] = React.useState(false);

  // Reset state only when drawer opens
  const wasOpenRef = React.useRef(false);
  React.useEffect(() => {
    if (checkoutOpen && !wasOpenRef.current) {
      setOrderResult(null);
      setPaymentCompleted(false);
      setError(null);
      setCopied(false);
    }
    wasOpenRef.current = checkoutOpen;
  }, [checkoutOpen]);

  // Initialize reservation, zones, and customer profile when drawer opens
  React.useEffect(() => {
    if (!checkoutOpen || orderResult) return;

    if (customer) {
      setCustomerName((prev) => prev || customer.name);
      setCustomerPhone((prev) => prev || customer.phone);
      apiClient
        .getWallet()
        .then(setWallet)
        .catch(() => setWallet(null));
    }

    if (cart.items.length > 0 && !checkoutSessionId) {
      const sid = `chk-${getOrCreateSessionToken()}-${Date.now()}`;
      setCheckoutSessionId(sid);
      apiClient
        .reserveCheckout(
          sid,
          cart.items.map((i) => ({
            variantId: i.variantId,
            quantity: i.quantity,
          }))
        )
        .then((res) => {
          setExpiresAt(new Date(res.expiresAt));
        })
        .catch((err) => {
          setError(
            err instanceof Error
              ? err.message
              : "Could not reserve stock for checkout"
          );
        });

      apiClient.trackEvent({ eventType: "checkout_start" });
    }

    setZonesLoading(true);
    apiClient
      .getShippingZones()
      .then((list) => {
        setZones(list);
        if (list[0]) setSelectedZoneId((prev) => prev || list[0]!.id);
      })
      .catch(() => setZones([]))
      .finally(() => setZonesLoading(false));
  }, [checkoutOpen, orderResult, cart.items, customer, checkoutSessionId]);

  React.useEffect(() => {
    if (!checkoutOpen) {
      setCheckoutSessionId("");
      setExpiresAt(null);
    }
  }, [checkoutOpen]);

  // Countdown timer
  React.useEffect(() => {
    if (!expiresAt) return;
    const tick = () => {
      const diff = Math.max(
        0,
        Math.floor((expiresAt.getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(diff);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);

  // Background debounced wallet lookup as customer types phone number
  React.useEffect(() => {
    if (!checkoutOpen || orderResult) return;
    const digits = customerPhone.replace(/\D/g, "");
    if (digits.length < 10) {
      if (!customer) setWallet(null);
      return;
    }
    const timer = setTimeout(() => {
      apiClient
        .lookupWalletByPhone(customerPhone.trim())
        .then((res) => {
          if (res.hasBalance) {
            setWallet(res);
          } else {
            setWallet(null);
            setUseCredit(false);
            setUseCoins(false);
          }
        })
        .catch(() => {
          if (!customer) setWallet(null);
        });
    }, 400);
    return () => clearTimeout(timer);
  }, [customerPhone, checkoutOpen, orderResult, customer]);

  // Calculate shipping quote when zone or subtotal changes
  React.useEffect(() => {
    if (!selectedZoneId || !checkoutOpen) return;
    const subtotal = Number.parseFloat(cart.subtotalAmount || "0");
    apiClient
      .calculateShipping({
        zoneId: selectedZoneId,
        subtotalAmount: subtotal,
        totalWeightGrams: cart.totalWeightGrams,
      })
      .then(setShippingQuote)
      .catch(() => setShippingQuote(null));
  }, [
    selectedZoneId,
    cart.subtotalAmount,
    cart.totalWeightGrams,
    checkoutOpen,
  ]);

  // Keep VAT / applied coupon preview synced with subtotal changes
  React.useEffect(() => {
    if (!checkoutOpen) return;
    const sub = Number.parseFloat(cart.subtotalAmount || "0") || 0;
    if (sub <= 0) return;
    apiClient
      .previewCheckout({
        subtotalAmount: sub,
        couponCode: appliedCoupon.couponCode ?? undefined,
      })
      .then((res) => setAppliedCoupon(res))
      .catch(() => undefined);
  }, [checkoutOpen, cart.subtotalAmount, appliedCoupon.couponCode]);

  if (!checkoutOpen) return null;

  const subtotal = Number.parseFloat(cart.subtotalAmount || "0") || 0;
  const rawShippingFee =
    Number.parseFloat(String(shippingQuote?.shippingFee ?? "0")) || 0;
  const shippingFee = appliedCoupon.freeShipping ? 0 : rawShippingFee;
  const couponDiscount = appliedCoupon.discountAmount;
  const exclusiveVat = appliedCoupon.exclusiveVat;
  const grossTotal =
    Math.max(0, subtotal - couponDiscount) + exclusiveVat + shippingFee;
  const selectedZone = zones.find((z) => z.id === selectedZoneId);
  const maxCredit = wallet ? Math.min(wallet.creditBalance, grossTotal) : 0;
  const creditApplied = useCredit ? maxCredit : 0;
  const remainingAfterCredit = Math.max(0, grossTotal - creditApplied);
  const maxCoinDiscount = wallet
    ? Math.min(wallet.coinValueInCurrency, remainingAfterCredit)
    : 0;
  const coinsToRedeem =
    useCoins && wallet && wallet.coinRedemptionValue > 0
      ? Math.floor(maxCoinDiscount / wallet.coinRedemptionValue)
      : 0;
  const coinDiscount = wallet
    ? coinsToRedeem * wallet.coinRedemptionValue
    : 0;
  const finalTotal = Math.max(
    0,
    Math.round((grossTotal - creditApplied - coinDiscount) * 100) / 100
  );

  const isSignedInSamePhone = Boolean(
    customer &&
      customer.phone.replace(/\D/g, "").slice(-10) ===
        customerPhone.replace(/\D/g, "").slice(-10)
  );

  async function handleApplyCoupon() {
    const trimmed = couponCode.trim().toUpperCase();
    setCouponError(null);
    if (!trimmed) {
      setAppliedCoupon((prev) => ({
        ...prev,
        couponCode: null,
        discountAmount: 0,
        freeShipping: false,
      }));
      return;
    }
    setCouponBusy(true);
    try {
      const res = await apiClient.previewCheckout({
        subtotalAmount: subtotal,
        couponCode: trimmed,
      });
      setAppliedCoupon(res);
    } catch (err) {
      setCouponError(
        err instanceof Error ? err.message : "Invalid coupon code"
      );
      setAppliedCoupon((prev) => ({
        ...prev,
        couponCode: null,
        discountAmount: 0,
        freeShipping: false,
      }));
    } finally {
      setCouponBusy(false);
    }
  }

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  async function handleRequestRedeemOtp() {
    if (!customerPhone.trim()) return;
    setOtpBusy(true);
    setError(null);
    try {
      await apiClient.requestOtp(customerPhone.trim(), "wallet_redeem");
      setOtpRequested(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send OTP");
    } finally {
      setOtpBusy(false);
    }
  }

  async function handleCompletePayment() {
    if (!orderResult) return;
    const isFullOnline = orderResult.order.orderStatus === "pending";
    setPaying(true);
    setError(null);
    try {
      const res = await apiClient.payOrder({
        orderNumber: orderResult.order.orderNumber,
        phone: customerPhone.trim(),
        paymentType: isFullOnline ? "full_online" : "delivery_fee",
        gateway: paymentGateway,
      });
      setOrderResult({
        ...orderResult,
        order: res.order,
        requiresPrepaidDelivery: false,
      });
      setPaymentCompleted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment failed");
    } finally {
      setPaying(false);
    }
  }

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    if (cart.items.length === 0) return;
    if (!selectedZoneId) {
      setError("Please select a delivery zone.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await apiClient.submitCheckout({
        checkoutSessionId: checkoutSessionId || undefined,
        idempotencyKey: checkoutSessionId || undefined,
        couponCode: couponCode.trim() ? couponCode.trim().toUpperCase() : undefined,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        shippingZoneId: selectedZoneId,
        shippingRateId: shippingQuote?.rateId,
        shippingAddress: {
          recipientName: customerName.trim(),
          phone: customerPhone.trim(),
          addressLine: addressLine.trim(),
          city: city.trim() || undefined,
          area: area.trim() || undefined,
          notes: notes.trim() || undefined,
        },
        items: cart.items.map((i) => ({
          variantId: i.variantId,
          quantity: i.quantity,
        })),
        paymentMethod,
        walletCreditToUse: creditApplied,
        coinsToRedeem,
        walletOtpCode:
          (creditApplied > 0 || coinsToRedeem > 0) && otpCode.trim()
            ? otpCode.trim()
            : undefined,
      });

      setOrderResult(res);
      saveRecentOrder({
        orderNumber: res.order.orderNumber,
        phone: customerPhone.trim(),
        totalAmount: res.order.totalAmount,
        createdAt: new Date().toISOString(),
      });
      await refreshCart();
      apiClient.trackEvent({
        eventType: "purchase",
        orderId: res.order.id,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to place order");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-end sm:items-stretch">
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-xs"
        onClick={() => setCheckoutOpen(false)}
      />
      <aside className="serein-frosted relative z-10 flex h-[92dvh] w-full flex-col rounded-t-3xl border-t border-[var(--serein-border)] shadow-2xl sm:h-full sm:w-[480px] sm:rounded-none sm:border-t-0 sm:border-l lg:w-[520px]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--serein-border)] px-6 py-4">
          <div>
            <h2 className="serein-display text-xl font-medium text-[var(--serein-ink)]">
              Express Checkout
            </h2>
            {expiresAt && !orderResult ? (
              <p className="serein-tabular mt-0.5 flex items-center gap-1.5 text-xs text-[var(--serein-terracotta)]">
                <Clock className="h-3.5 w-3.5" />
                Your pieces are reserved for {mins}:{secs}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => setCheckoutOpen(false)}
            aria-label="Close checkout"
            className="rounded-full p-1.5 text-[var(--serein-muted)] hover:bg-[var(--serein-card)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {orderResult ? (
            <div className="space-y-5 rounded-2xl border border-[var(--serein-border)] bg-[var(--serein-surface)] p-6">
              {error ? (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                  {error}
                </div>
              ) : null}

              <div className="flex items-center gap-3 text-emerald-700">
                <CheckCircle2 className="h-6 w-6" />
                <div>
                  <p className="text-xs font-semibold tracking-wider uppercase">
                    {orderResult.order.orderStatus === "pending_delivery_fee"
                      ? "Awaiting Delivery Fee Payment"
                      : orderResult.order.orderStatus === "pending"
                        ? "Awaiting Online Payment"
                        : paymentCompleted
                          ? "Payment Verified & Confirmed"
                          : "Order Confirmed"}
                  </p>
                  <h3 className="serein-display text-2xl font-medium text-[var(--serein-ink)]">
                    Thank you, {customerName}
                  </h3>
                </div>
              </div>

              <div className="rounded-xl bg-[var(--serein-card)] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--serein-muted)]">
                    Order Number
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(orderResult.order.orderNumber);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1800);
                    }}
                    className="serein-tabular inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-[var(--serein-ink)]"
                  >
                    {orderResult.order.orderNumber}
                    <Copy className="h-3.5 w-3.5 text-[var(--serein-muted)]" />
                  </button>
                </div>
                {copied ? (
                  <p className="mt-1 text-right text-[11px] text-emerald-700">
                    Copied!
                  </p>
                ) : null}
                <div className="mt-3 flex items-center justify-between border-t border-[var(--serein-border)] pt-3 text-sm">
                  <span className="text-[var(--serein-muted)]">Total</span>
                  <span className="serein-tabular font-semibold text-[var(--serein-ink)]">
                    {currencySymbol}
                    {Number.parseFloat(orderResult.order.totalAmount).toLocaleString()}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className="text-[var(--serein-muted)]">Status</span>
                  <span className="font-medium capitalize text-[var(--serein-ink)]">
                    {orderResult.order.orderStatus.replace(/_/g, " ")} ·{" "}
                    {orderResult.order.paymentStatus.replace(/_/g, " ")}
                  </span>
                </div>
              </div>

              {!paymentCompleted &&
              (orderResult.order.orderStatus === "pending_delivery_fee" ||
                orderResult.order.orderStatus === "pending") ? (
                <div className="space-y-3 rounded-xl border border-[var(--serein-terracotta)]/30 bg-[var(--serein-bg)] p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--serein-ink)] uppercase">
                      {orderResult.order.orderStatus === "pending"
                        ? "Pay Full Order Total"
                        : "Pay Delivery Fee Now"}
                    </span>
                    <span className="serein-tabular font-semibold text-[var(--serein-terracotta)]">
                      {currencySymbol}
                      {Number.parseFloat(
                        orderResult.order.orderStatus === "pending"
                          ? orderResult.order.totalAmount
                          : orderResult.order.shippingFee
                      ).toLocaleString()}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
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
                        onClick={() => setPaymentGateway(gw.id)}
                        className={`rounded-lg border py-2 text-xs font-medium ${
                          paymentGateway === gw.id
                            ? "border-[var(--serein-ink)] bg-[var(--serein-ink)] text-[var(--serein-bg)]"
                            : "border-[var(--serein-border)] bg-[var(--serein-surface)] text-[var(--serein-ink)]"
                        }`}
                      >
                        {gw.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={paying}
                    onClick={handleCompletePayment}
                    className="w-full rounded-full bg-[var(--serein-terracotta)] py-2.5 text-xs font-semibold tracking-wider text-white uppercase transition-opacity hover:opacity-90 disabled:opacity-50"
                  >
                    {paying
                      ? "Processing Payment..."
                      : `Pay ${currencySymbol}${Number.parseFloat(
                          orderResult.order.orderStatus === "pending"
                            ? orderResult.order.totalAmount
                            : orderResult.order.shippingFee
                        ).toLocaleString()} Now`}
                  </button>
                </div>
              ) : null}

              <Link
                href={`/orders/track?order=${encodeURIComponent(orderResult.order.orderNumber)}&phone=${encodeURIComponent(customerPhone)}`}
                onClick={() => setCheckoutOpen(false)}
                className="block w-full rounded-full bg-[var(--serein-ink)] py-3 text-center text-xs font-semibold tracking-[0.12em] text-[var(--serein-bg)] uppercase"
              >
                View Live Receipt &amp; Track Order
              </Link>
            </div>
          ) : (
            <form id="serein-checkout-form" onSubmit={handlePlaceOrder} className="space-y-5">
              {error ? (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                  {error}
                </div>
              ) : null}

              {/* 1. Contact & Phone-First Wallet Recognition */}
              <div className="space-y-3 rounded-2xl border border-[var(--serein-border)] bg-[var(--serein-surface)] p-4">
                <h3 className="text-xs font-semibold tracking-wider text-[var(--serein-ink)] uppercase">
                  1. Contact &amp; Wallet
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    id="checkout-name"
                    name="customerName"
                    required
                    placeholder="Full Name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full rounded-lg border border-[var(--serein-border)] bg-[var(--serein-bg)] px-3 py-2 text-sm outline-none focus:border-[var(--serein-ink)]"
                  />
                  <input
                    id="checkout-phone"
                    name="customerPhone"
                    required
                    placeholder="Phone (e.g. 01712345678)"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full rounded-lg border border-[var(--serein-border)] bg-[var(--serein-bg)] px-3 py-2 text-sm outline-none focus:border-[var(--serein-ink)]"
                  />
                </div>

                {wallet && (wallet.coinBalance > 0 || wallet.creditBalance > 0) ? (
                  <div className="space-y-2.5 rounded-xl bg-[var(--serein-card)] p-3 text-xs">
                    <div className="font-medium text-emerald-700">
                      Rewards Found for {wallet.phone}
                    </div>
                    {wallet.coinBalance > 0 ? (
                      <label className="flex cursor-pointer items-center justify-between">
                        <span>
                          Use {wallet.coinBalance} Loyalty Coins (save{" "}
                          {currencySymbol}
                          {wallet.coinValueInCurrency.toLocaleString()})
                        </span>
                        <input
                          type="checkbox"
                          checked={useCoins}
                          onChange={(e) => setUseCoins(e.target.checked)}
                        />
                      </label>
                    ) : null}
                    {wallet.creditBalance > 0 ? (
                      <label className="flex cursor-pointer items-center justify-between">
                        <span>
                          Use Store Credit ({currencySymbol}
                          {wallet.creditBalance.toLocaleString()})
                        </span>
                        <input
                          type="checkbox"
                          checked={useCredit}
                          onChange={(e) => setUseCredit(e.target.checked)}
                        />
                      </label>
                    ) : null}
                    {(useCoins || useCredit) && !isSignedInSamePhone ? (
                      <div className="space-y-2 border-t border-[var(--serein-border)] pt-2">
                        {!otpRequested ? (
                          <button
                            type="button"
                            disabled={otpBusy}
                            onClick={handleRequestRedeemOtp}
                            className="rounded-full border border-[var(--serein-ink)] px-3 py-1 text-[11px] font-medium text-[var(--serein-ink)] hover:bg-[var(--serein-ink)] hover:text-[var(--serein-bg)]"
                          >
                            {otpBusy ? "Sending OTP..." : "Send OTP to Redeem"}
                          </button>
                        ) : (
                          <div className="flex items-center gap-2">
                            <input
                              id="checkout-wallet-otp"
                              name="walletOtpCode"
                              inputMode="numeric"
                              autoComplete="one-time-code"
                              required
                              placeholder="Enter OTP code to apply coins/credit"
                              value={otpCode}
                              onChange={(e) => setOtpCode(e.target.value)}
                              className="flex-1 rounded-lg border border-[var(--serein-border)] bg-[var(--serein-surface)] px-3 py-1.5 text-xs outline-none"
                            />
                            <button
                              type="button"
                              disabled={otpBusy}
                              onClick={handleRequestRedeemOtp}
                              className="shrink-0 text-[11px] font-medium text-[var(--serein-terracotta)] underline underline-offset-2 disabled:opacity-50"
                            >
                              {otpBusy ? "Sending..." : "Resend"}
                            </button>
                          </div>
                        )}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>

              {/* 2. Delivery Address & Zone */}
              <div className="space-y-3 rounded-2xl border border-[var(--serein-border)] bg-[var(--serein-surface)] p-4">
                <h3 className="text-xs font-semibold tracking-wider text-[var(--serein-ink)] uppercase">
                  2. Delivery Details
                </h3>
                <select
                  id="checkout-zone"
                  name="shippingZoneId"
                  required
                  disabled={zonesLoading}
                  value={selectedZoneId}
                  onChange={(e) => setSelectedZoneId(e.target.value)}
                  className="w-full rounded-lg border border-[var(--serein-border)] bg-[var(--serein-bg)] px-3 py-2 text-sm outline-none focus:border-[var(--serein-ink)]"
                >
                  {zonesLoading ? (
                    <option value="">Loading delivery zones...</option>
                  ) : zones.length === 0 ? (
                    <option value="">No delivery zones configured</option>
                  ) : (
                    zones.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.name}
                      </option>
                    ))
                  )}
                </select>
                <input
                  id="checkout-address"
                  name="addressLine"
                  required
                  placeholder="Full Street Address"
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                  className="w-full rounded-lg border border-[var(--serein-border)] bg-[var(--serein-bg)] px-3 py-2 text-sm outline-none focus:border-[var(--serein-ink)]"
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    id="checkout-city"
                    name="city"
                    placeholder="City"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-lg border border-[var(--serein-border)] bg-[var(--serein-bg)] px-3 py-2 text-sm outline-none focus:border-[var(--serein-ink)]"
                  />
                  <input
                    id="checkout-area"
                    name="area"
                    placeholder="Area / District"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    className="w-full rounded-lg border border-[var(--serein-border)] bg-[var(--serein-bg)] px-3 py-2 text-sm outline-none focus:border-[var(--serein-ink)]"
                  />
                </div>
                <input
                  id="checkout-notes"
                  name="notes"
                  placeholder="Delivery note (optional)"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-lg border border-[var(--serein-border)] bg-[var(--serein-bg)] px-3 py-2 text-sm outline-none focus:border-[var(--serein-ink)]"
                />
              </div>

              {/* 3. Payment Method */}
              <div className="space-y-2 rounded-2xl border border-[var(--serein-border)] bg-[var(--serein-surface)] p-4">
                <h3 className="text-xs font-semibold tracking-wider text-[var(--serein-ink)] uppercase">
                  3. Payment Method
                </h3>
                {cms?.store.requirePrepaidDeliveryFee &&
                paymentMethod === "cod" ? (
                  <p className="text-xs text-[var(--serein-amber-ink)]">
                    Prepaid delivery fee applies for Cash on Delivery orders.
                  </p>
                ) : null}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("cod")}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-medium ${
                      paymentMethod === "cod"
                        ? "border-[var(--serein-ink)] bg-[var(--serein-ink)] text-[var(--serein-bg)]"
                        : "border-[var(--serein-border)] bg-[var(--serein-bg)] text-[var(--serein-ink)]"
                    }`}
                  >
                    {cms?.store.requirePrepaidDeliveryFee
                      ? "COD (Prepay Delivery)"
                      : "Cash on Delivery"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("online")}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-medium ${
                      paymentMethod === "online"
                        ? "border-[var(--serein-ink)] bg-[var(--serein-ink)] text-[var(--serein-bg)]"
                        : "border-[var(--serein-border)] bg-[var(--serein-bg)] text-[var(--serein-ink)]"
                    }`}
                  >
                    Online Payment
                  </button>
                </div>
                <div className="space-y-1.5 pt-2">
                  <div className="flex gap-2">
                    <input
                      placeholder="Promo code (e.g. WELCOME10)"
                      value={couponCode}
                      onChange={(e) => {
                        setCouponCode(e.target.value.toUpperCase());
                        setCouponError(null);
                      }}
                      className="flex-1 rounded-lg border border-[var(--serein-border)] bg-[var(--serein-bg)] px-3 py-2 font-mono text-base uppercase outline-none focus:border-[var(--serein-ink)] sm:text-xs"
                    />
                    <button
                      type="button"
                      disabled={couponBusy}
                      onClick={() => void handleApplyCoupon()}
                      className="rounded-lg border border-[var(--serein-ink)] px-3.5 py-2 text-xs font-semibold text-[var(--serein-ink)] transition-colors hover:bg-[var(--serein-ink)] hover:text-[var(--serein-bg)] disabled:opacity-50"
                    >
                      {couponBusy ? "..." : "Apply"}
                    </button>
                  </div>
                  {couponError ? (
                    <p className="text-[11px] text-red-600">{couponError}</p>
                  ) : appliedCoupon.couponCode ? (
                    <p className="text-[11px] font-medium text-emerald-700">
                      Applied {appliedCoupon.couponCode}
                      {appliedCoupon.discountAmount > 0
                        ? ` (-${currencySymbol}${appliedCoupon.discountAmount.toLocaleString()})`
                        : appliedCoupon.freeShipping
                          ? " (Free Shipping)"
                          : ""}
                    </p>
                  ) : null}
                </div>
              </div>
            </form>
          )}
        </div>

        {/* Footer Totals & Submit */}
        {!orderResult && cart.items.length > 0 ? (
          <div className="border-t border-[var(--serein-border)] bg-[var(--serein-surface)]/95 px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6">
            {error ? (
              <div className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                {error}
              </div>
            ) : null}
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-[var(--serein-muted)]">
                <span>Subtotal</span>
                <span className="serein-tabular">
                  {currencySymbol}
                  {subtotal.toLocaleString()}
                </span>
              </div>
              {couponDiscount > 0 ? (
                <div className="flex justify-between text-emerald-700">
                  <span>Promo ({appliedCoupon.couponCode})</span>
                  <span className="serein-tabular">
                    -{currencySymbol}
                    {couponDiscount.toLocaleString()}
                  </span>
                </div>
              ) : null}
              {exclusiveVat > 0 ? (
                <div className="flex justify-between text-[var(--serein-muted)]">
                  <span>VAT ({appliedCoupon.vatRatePct}%)</span>
                  <span className="serein-tabular">
                    {currencySymbol}
                    {exclusiveVat.toLocaleString()}
                  </span>
                </div>
              ) : null}
              <div className="flex justify-between text-[var(--serein-muted)]">
                <span>
                  Shipping{" "}
                  {selectedZone
                    ? `(${selectedZone.name})`
                    : shippingQuote?.rateName
                      ? `(${shippingQuote.rateName})`
                      : ""}
                </span>
                <span className="serein-tabular">
                  {shippingFee === 0
                    ? "Free"
                    : `${currencySymbol}${shippingFee.toLocaleString()}`}
                </span>
              </div>
              {creditApplied > 0 ? (
                <div className="flex justify-between text-emerald-700">
                  <span>Store Credit</span>
                  <span className="serein-tabular">
                    -{currencySymbol}
                    {creditApplied.toLocaleString()}
                  </span>
                </div>
              ) : null}
              {coinDiscount > 0 ? (
                <div className="flex justify-between text-emerald-700">
                  <span>Loyalty Coins ({coinsToRedeem})</span>
                  <span className="serein-tabular">
                    -{currencySymbol}
                    {coinDiscount.toLocaleString()}
                  </span>
                </div>
              ) : null}
              <div className="flex justify-between border-t border-[var(--serein-border)] pt-2 text-sm font-semibold text-[var(--serein-ink)]">
                <span>Total</span>
                <span className="serein-tabular">
                  {currencySymbol}
                  {finalTotal.toLocaleString()}
                </span>
              </div>
            </div>

            <button
              type="submit"
              form="serein-checkout-form"
              disabled={submitting || !selectedZoneId}
              className="mt-4 w-full rounded-full bg-[var(--serein-ink)] py-3 text-xs font-semibold tracking-[0.12em] text-[var(--serein-bg)] uppercase transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {submitting ? "Placing Order..." : "Confirm & Place Order"}
            </button>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
