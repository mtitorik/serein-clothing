"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { Footer } from "./Footer";
import { Navbar } from "./Navbar";
import { StorefrontPopupModal } from "./StorefrontPopupModal";
import { StorefrontProvider, useStorefront } from "./StorefrontProvider";
import type { CmsBundle } from "@/types/api-contract";
import "@/app/storefront-theme.css";

const AccountDrawer = dynamic(
  () => import("./AccountDrawer").then((m) => m.AccountDrawer),
  { ssr: false }
);
const WishlistDrawer = dynamic(
  () => import("./WishlistDrawer").then((m) => m.WishlistDrawer),
  { ssr: false }
);
const BagDrawer = dynamic(
  () => import("./BagDrawer").then((m) => m.BagDrawer),
  { ssr: false }
);
const CheckoutDrawer = dynamic(
  () => import("./CheckoutDrawer").then((m) => m.CheckoutDrawer),
  { ssr: false }
);
const SearchCommandModal = dynamic(
  () => import("./SearchCommandModal").then((m) => m.SearchCommandModal),
  { ssr: false }
);

function StorefrontInner({ children }: { children: React.ReactNode }) {
  const {
    cms,
    searchOpen,
    accountOpen,
    wishlistOpen,
    bagOpen,
    checkoutOpen,
  } = useStorefront();

  if (cms?.store.maintenanceMode) {
    return (
      <div className="serein-storefront flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <h1 className="serein-display text-3xl font-medium text-[var(--serein-ink)] sm:text-4xl">
          We&apos;ll be back shortly
        </h1>
        <p className="mt-3 max-w-md text-sm text-[var(--serein-muted)]">
          {cms.store.maintenanceMessage?.trim() ||
            "Our store is currently undergoing scheduled maintenance. Thank you for your patience."}
        </p>
      </div>
    );
  }

  return (
    <div className="serein-storefront flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      {searchOpen ? <SearchCommandModal /> : null}
      {accountOpen ? <AccountDrawer /> : null}
      {wishlistOpen ? <WishlistDrawer /> : null}
      {bagOpen ? <BagDrawer /> : null}
      {checkoutOpen ? <CheckoutDrawer /> : null}
      <StorefrontPopupModal />
    </div>
  );
}

export function StorefrontShell({
  children,
  initialCms = null,
}: {
  children: React.ReactNode;
  initialCms?: CmsBundle | null;
}) {
  return (
    <StorefrontProvider initialCms={initialCms}>
      <StorefrontInner>{children}</StorefrontInner>
    </StorefrontProvider>
  );
}
