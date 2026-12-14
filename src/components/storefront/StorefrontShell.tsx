"use client";

import * as React from "react";
import { AccountDrawer } from "./AccountDrawer";
import { WishlistDrawer } from "./WishlistDrawer";
import { BagDrawer } from "./BagDrawer";
import { CheckoutDrawer } from "./CheckoutDrawer";
import { Footer } from "./Footer";
import { Navbar } from "./Navbar";
import { SearchCommandModal } from "./SearchCommandModal";
import { StorefrontPopupModal } from "./StorefrontPopupModal";
import { StorefrontProvider, useStorefront } from "./StorefrontProvider";
import type { CmsBundle } from "@/types/api-contract";
import "@/app/storefront-theme.css";

function StorefrontInner({ children }: { children: React.ReactNode }) {
  const { cms } = useStorefront();

  if (cms?.store.maintenanceMode) {
    return (
      <div className="serein-storefront flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <p className="text-[11px] font-semibold tracking-[0.2em] text-[var(--serein-muted)] uppercase">
          {cms.store.storeName}
        </p>
        <h1 className="serein-display mt-3 text-3xl font-medium text-[var(--serein-ink)] sm:text-4xl">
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
      <SearchCommandModal />
      <AccountDrawer />
      <WishlistDrawer />
      <BagDrawer />
      <CheckoutDrawer />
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
