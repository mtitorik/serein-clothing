"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Coins, LogOut, Package, ShieldCheck, Wallet } from "lucide-react";
import { StorefrontShell } from "@/components/storefront/StorefrontShell";
import { useStorefront } from "@/components/storefront/StorefrontProvider";
import { apiClient } from "@/lib/api-client";
import type { WalletSummary } from "@/types/api-contract";

function AccountContent() {
  const { customer, setCustomerSession, logoutCustomer, currencySymbol } =
    useStorefront();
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
    if (!customer) {
      setWallet(null);
      setOrders([]);
      return;
    }
    apiClient
      .getWallet()
      .then(setWallet)
      .catch(() => setWallet(null));
    apiClient
      .getMyOrders()
      .then(setOrders)
      .catch(() => setOrders([]));
  }, [customer]);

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
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <p className="text-[11px] font-semibold tracking-[0.16em] text-[var(--serein-muted)] uppercase">
        Client Portal
      </p>
      <h1 className="serein-display mt-1 text-3xl font-medium text-[var(--serein-ink)] sm:text-4xl">
        Wallet &amp; Account
      </h1>

      {!customer ? (
        <div className="mt-8 max-w-md rounded-2xl border border-[var(--serein-border)] bg-[var(--serein-surface)] p-6">
          <h2 className="text-sm font-semibold text-[var(--serein-ink)]">
            Sign in with Phone OTP
          </h2>
          <p className="mt-1 text-xs text-[var(--serein-muted)]">
            Access your phone-linked Store Credit, Loyalty Coins, and saved bag.
          </p>

          {error ? (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          ) : null}

          {!otpSent ? (
            <form onSubmit={handleRequestOtp} className="mt-5 space-y-3">
              <input
                required
                placeholder="Phone (e.g. 01712345678)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-lg border border-[var(--serein-border)] bg-[var(--serein-bg)] px-3 py-2.5 text-sm outline-none"
              />
              <input
                placeholder="Your Name (for new accounts)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-[var(--serein-border)] bg-[var(--serein-bg)] px-3 py-2.5 text-sm outline-none"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-full bg-[var(--serein-ink)] py-3 text-xs font-semibold tracking-wider text-[var(--serein-bg)] uppercase disabled:opacity-50"
              >
                {busy ? "Sending Code..." : "Send OTP Code"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="mt-5 space-y-3">
              <input
                required
                placeholder="Enter OTP code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full rounded-lg border border-[var(--serein-border)] bg-[var(--serein-bg)] px-3 py-2.5 text-sm outline-none"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-full bg-[var(--serein-ink)] py-3 text-xs font-semibold tracking-wider text-[var(--serein-bg)] uppercase disabled:opacity-50"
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
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--serein-border)] bg-[var(--serein-surface)] p-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
                <ShieldCheck className="h-4 w-4" /> Verified Client
              </div>
              <h2 className="serein-display mt-1 text-2xl font-medium">
                {customer.name}
              </h2>
              <p className="serein-tabular text-xs text-[var(--serein-muted)]">
                {customer.phone}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href="/orders/track"
                className="rounded-full border border-[var(--serein-border)] px-4 py-2 text-xs font-medium hover:border-[var(--serein-ink)]"
              >
                Track an Order
              </Link>
              <button
                type="button"
                onClick={logoutCustomer}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--serein-card)] px-4 py-2 text-xs font-medium text-[var(--serein-ink)]"
              >
                <LogOut className="h-3.5 w-3.5" /> Sign Out
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-[var(--serein-border)] bg-[var(--serein-card)]/60 p-6">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[var(--serein-muted)] uppercase">
                <Wallet className="h-4 w-4 text-[var(--serein-terracotta)]" />
                Store Credit
              </div>
              <p className="serein-tabular mt-2 text-3xl font-semibold text-[var(--serein-ink)]">
                {currencySymbol}
                {(
                  Number.parseFloat(String(wallet?.creditBalance ?? "0")) || 0
                ).toLocaleString()}
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--serein-border)] bg-[var(--serein-card)]/60 p-6">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[var(--serein-muted)] uppercase">
                <Coins className="h-4 w-4 text-[var(--serein-terracotta)]" />
                Loyalty Coins
              </div>
              <p className="serein-tabular mt-2 text-3xl font-semibold text-[var(--serein-ink)]">
                {(wallet?.coinBalance ?? 0).toLocaleString()}
              </p>
              {wallet ? (
                <p className="serein-tabular mt-1 text-xs text-[var(--serein-muted)]">
                  Redeemable value: {currencySymbol}
                  {(
                    wallet.coinValueInCurrency ??
                    wallet.coinBalance ??
                    0
                  ).toLocaleString()}
                </p>
              ) : null}
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--serein-border)] bg-[var(--serein-surface)] p-6">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[var(--serein-ink)] uppercase">
                <Package className="h-4 w-4 text-[var(--serein-terracotta)]" />
                Your Orders ({orders.length})
              </h3>
            </div>
            {orders.length === 0 ? (
              <p className="mt-3 text-xs text-[var(--serein-muted)]">
                No orders found for {customer.phone} yet.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-[var(--serein-border)]">
                {orders.map((ord) => (
                  <li
                    key={ord.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                  >
                    <div>
                      <p className="font-mono text-sm font-semibold text-[var(--serein-ink)]">
                        {ord.orderNumber}
                      </p>
                      <p className="mt-0.5 capitalize text-[var(--serein-muted)]">
                        {ord.orderStatus.replace(/_/g, " ")} ·{" "}
                        {new Date(ord.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="serein-tabular text-sm font-semibold text-[var(--serein-ink)]">
                        {currencySymbol}
                        {Number.parseFloat(ord.totalAmount).toLocaleString()}
                      </span>
                      <Link
                        href={`/orders/track?order=${encodeURIComponent(ord.orderNumber)}&phone=${encodeURIComponent(customer.phone)}`}
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--serein-border)] px-3 py-1.5 text-xs font-medium text-[var(--serein-ink)] hover:border-[var(--serein-ink)]"
                      >
                        {ord.orderStatus === "pending_delivery_fee" ||
                        ord.orderStatus === "pending"
                          ? "Pay / Track"
                          : "View Receipt"}
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {wallet && wallet.transactions.length > 0 ? (
            <div className="rounded-2xl border border-[var(--serein-border)] bg-[var(--serein-surface)] p-6">
              <h3 className="text-xs font-semibold tracking-wider text-[var(--serein-ink)] uppercase">
                Wallet Ledger
              </h3>
              <ul className="mt-4 divide-y divide-[var(--serein-border)]">
                {wallet.transactions.map((tx) => (
                  <li
                    key={tx.id}
                    className="flex items-center justify-between py-3 text-xs"
                  >
                    <div>
                      <p className="font-medium text-[var(--serein-ink)]">
                        {tx.note ?? tx.reasonType}
                      </p>
                      <p className="text-[var(--serein-muted)]">
                        {new Date(tx.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <span className="serein-tabular font-semibold text-[var(--serein-ink)]">
                      {Number.parseFloat(tx.deltaAmount) >= 0 ? "+" : ""}
                      {tx.deltaAmount}{" "}
                      {tx.currencyType === "coin" ? "coins" : currencySymbol}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

export default function AccountPage() {
  return (
    <StorefrontShell>
      <AccountContent />
    </StorefrontShell>
  );
}
