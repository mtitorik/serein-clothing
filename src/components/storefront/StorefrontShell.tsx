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
import { StorefrontProvider } from "./StorefrontProvider";
import type { CmsBundle } from "@/types/api-contract";
import "@/app/storefront-theme.css";

export function StorefrontShell({
  children,
  initialCms = null,
}: {
  children: React.ReactNode;
  initialCms?: CmsBundle | null;
}) {
  return (
    <StorefrontProvider initialCms={initialCms}>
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
    </StorefrontProvider>
  );
}
