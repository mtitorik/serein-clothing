"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Coins,
  LogOut,
  Package,
  ShieldCheck,
  User,
  Wallet,
  X,
} from "lucide-react";
import { apiClient } from "@/lib/api-client";
import type { WalletSummary } from "@/types/api-contract";
import { useStorefront } from "./StorefrontProvider";

export function AccountDrawer() {
  const {
    accountOpen,
    setAccountOpen,
    customer,
    setCustomerSession,
    logoutCustomer,
    currencySymbol,
  } = useStorefront();

  const [phone, setPhone] = React.useState("");
  const [name, setName] = React.useState("");
  const [code, setCode] = React.useState("");
  const [otpSent, setOtpSent] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [wallet, setWallet] = React.useState<WalletSummary | null>(null);
  const [orders, setOrders] = React.useState<
    Array<{
      id: string;
      orderNumber: string;
      orderStatus: string;
      paymentStatus: string;
      totalAmount: string;
      createdAt: string;
    }>
  >([]);

  React.useEffect(() => {
    if (!accountOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        setAccountOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [accountOpen, setAccountOpen]);

  React.useEffect(() => {
    if (!accountOpen || !customer) {
      if (!customer) {
        setWallet(null);
        setOrders([]);
      }
      return;
    }
    let cancelled = false;
    apiClient
      .getWallet()
      .then((w) => {
        if (!cancelled) setWallet(w);
      })
      .catch(() => {
        if (!cancelled) setWallet(null);
      });
    apiClient
      .getMyOrders()
      .then((list) => {
        if (!cancelled) setOrders(list);
      })
      .catch(() => {
        if (!cancelled) setOrders([]);
      });
    return () => {
      cancelled = true;
    };
  }, [accountOpen, customer]);

  if (!accountOpen) return null;

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await apiClient.requestOtp(phone.trim(), "login");
      setOtpSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send OTP");
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const auth = await apiClient.verifyOtp(
        phone.trim(),
        code.trim(),
        name.trim() || undefined
      );
      await setCustomerSession(auth.token, auth.customer);
      setOtpSent(false);
      setCode("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid OTP code");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/35 backdrop-blur-xs"
        onClick={() => setAccountOpen(false)}
      />
      <aside className="serein-frosted relative z-10 flex h-[100dvh] w-full max-w-md flex-col border-l border-[var(--serein-border)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--serein-border)] px-5 py-3.5 sm:px-6 sm:py-4">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-[var(--serein-terracotta)]" />
            <h2 className="serein-display text-xl font-medium">
              {customer ? customer.name : "Account & Wallet"}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setAccountOpen(false)}
            aria-label="Close account panel"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--serein-muted)] hover:bg-[var(--serein-card)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {!customer ? (
            <div className="space-y-5">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.16em] text-[var(--serein-muted)] uppercase">
                  Client Portal
                </p>
                <h3 className="serein-display mt-1 text-2xl font-medium text-[var(--serein-ink)]">
                  Sign in with Phone OTP
                </h3>
                <p className="mt-1 text-xs text-[var(--serein-muted)]">
                  Access your phone-linked Store Credit, Loyalty Coins, and order history.
                </p>
              </div>

              {error ? (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {error}
                </div>
              ) : null}

              {!otpSent ? (
                <form onSubmit={handleRequestOtp} className="space-y-3">
                  <input
                    required
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="Phone (e.g. 01712345678)"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-lg border border-[var(--serein-border)] bg-[var(--serein-bg)] px-3 py-2.5 text-base outline-none sm:text-sm"
                  />
                  <input
                    autoComplete="name"
                    placeholder="Your Name (for new accounts)"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-lg border border-[var(--serein-border)] bg-[var(--serein-bg)] px-3 py-2.5 text-base outline-none sm:text-sm"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full rounded-full bg-[var(--serein-ink)] py-3 text-xs font-semibold tracking-wider text-[var(--serein-bg)] uppercase transition-opacity hover:opacity-90 disabled:opacity-50"
                  >
                    {busy ? "Sending Code..." : "Send OTP Code"}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-3">
                  <input
                    required
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="Enter OTP code"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="w-full rounded-lg border border-[var(--serein-border)] bg-[var(--serein-bg)] px-3 py-2.5 text-base outline-none sm:text-sm"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full rounded-full bg-[var(--serein-ink)] py-3 text-xs font-semibold tracking-wider text-[var(--serein-bg)] uppercase transition-opacity hover:opacity-90 disabled:opacity-50"
                  >
                    {busy ? "Verifying..." : "Verify & Sign In"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(false);
                      setCode("");
                      setError(null);
                    }}
                    className="w-full text-center text-xs text-[var(--serein-muted)] underline hover:text-[var(--serein-ink)]"
                  >
                    Use a different phone number
                  </button>
                </form>
              )}

              <div className="border-t border-[var(--serein-border)] pt-4">
                <Link
                  href="/orders/track"
                  onClick={() => setAccountOpen(false)}
                  className="flex items-center justify-between rounded-xl border border-[var(--serein-border)] bg-[var(--serein-surface)] px-4 py-3 text-xs font-medium text-[var(--serein-ink)] transition-colors hover:border-[var(--serein-ink)]"
                >
                  <span>Track an Order</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[var(--serein-muted)]" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Profile Card */}
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--serein-border)] bg-[var(--serein-surface)] p-4">
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-700">
                    <ShieldCheck className="h-3.5 w-3.5" /> Verified Client
                  </div>
                  <p className="mt-1 text-sm font-semibold text-[var(--serein-ink)]">
                    {customer.name}
                  </p>
                  <p className="serein-tabular text-xs text-[var(--serein-muted)]">
                    {customer.phone}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={logoutCustomer}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--serein-card)] px-3 py-1.5 text-xs font-medium text-[var(--serein-ink)] transition-colors hover:bg-[var(--serein-border)]/50"
                >
                  <LogOut className="h-3.5 w-3.5" /> Sign Out
                </button>
              </div>

              {/* Wallet & Coins */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[var(--serein-border)] bg-[var(--serein-card)]/60 p-4">
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-[var(--serein-muted)] uppercase">
                    <Wallet className="h-3.5 w-3.5 text-[var(--serein-terracotta)]" />
                    Store Credit
                  </div>
                  <p className="serein-tabular mt-1.5 text-xl font-semibold text-[var(--serein-ink)]">
                    {currencySymbol}
                    {(
                      Number.parseFloat(String(wallet?.creditBalance ?? "0")) || 0
                    ).toLocaleString()}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--serein-border)] bg-[var(--serein-card)]/60 p-4">
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-[var(--serein-muted)] uppercase">
                    <Coins className="h-3.5 w-3.5 text-[var(--serein-terracotta)]" />
                    Loyalty Coins
                  </div>
                  <p className="serein-tabular mt-1.5 text-xl font-semibold text-[var(--serein-ink)]">
                    {(wallet?.coinBalance ?? 0).toLocaleString()}
                  </p>
                  {wallet ? (
                    <p className="serein-tabular mt-0.5 text-[11px] text-[var(--serein-muted)]">
                      Worth {currencySymbol}
                      {(
                        wallet.coinValueInCurrency ??
                        wallet.coinBalance ??
                        0
                      ).toLocaleString()}
                    </p>
                  ) : null}
                </div>
              </div>

              {/* Recent Orders */}
              <div className="rounded-xl border border-[var(--serein-border)] bg-[var(--serein-surface)] p-4">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[var(--serein-ink)] uppercase">
                    <Package className="h-3.5 w-3.5 text-[var(--serein-terracotta)]" />
                    Your Orders ({orders.length})
                  </h3>
                </div>
                {orders.length === 0 ? (
                  <p className="mt-3 text-xs text-[var(--serein-muted)]">
                    No orders found for {customer.phone} yet.
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-[var(--serein-border)]">
                    {orders.slice(0, 5).map((ord) => (
                      <li
                        key={ord.id}
                        className="flex items-center justify-between gap-2 py-2.5 text-xs"
                      >
                        <div>
                          <p className="font-mono font-semibold text-[var(--serein-ink)]">
                            {ord.orderNumber}
                          </p>
                          <p className="mt-0.5 capitalize text-[var(--serein-muted)]">
                            {ord.orderStatus.replace(/_/g, " ")} ·{" "}
                            {new Date(ord.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="serein-tabular font-semibold text-[var(--serein-ink)]">
                            {currencySymbol}
                            {Number.parseFloat(ord.totalAmount).toLocaleString()}
                          </span>
                          <Link
                            href={`/orders/track?order=${encodeURIComponent(ord.orderNumber)}&phone=${encodeURIComponent(customer.phone)}`}
                            onClick={() => setAccountOpen(false)}
                            className="inline-flex items-center gap-1 rounded-full border border-[var(--serein-border)] px-2.5 py-1 text-[11px] font-medium text-[var(--serein-ink)] hover:border-[var(--serein-ink)]"
                          >
                            {ord.orderStatus === "pending_delivery_fee" ||
                            ord.orderStatus === "pending"
                              ? "Pay"
                              : "Track"}
                          </Link>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>

        {customer ? (
          <div className="border-t border-[var(--serein-border)] px-6 py-4">
            <Link
              href="/account"
              onClick={() => setAccountOpen(false)}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-[var(--serein-border)] py-2.5 text-xs font-semibold tracking-wider text-[var(--serein-ink)] uppercase transition-colors hover:border-[var(--serein-ink)]"
            >
              View Full Account &amp; Ledger <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
