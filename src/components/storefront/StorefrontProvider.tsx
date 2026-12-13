"use client";

import * as React from "react";
import {
  apiClient,
  clearStoredCustomerSession,
  getOrCreateSessionToken,
  getStoredCustomerProfile,
  setStoredCustomerSession,
} from "@/lib/api-client";
import type {
  Cart,
  CmsBundle,
  CustomerProfile,
  Wishlist,
} from "@/types/api-contract";

interface StorefrontContextValue {
  cms: CmsBundle | null;
  currencySymbol: string;
  storeName: string;
  cart: Cart;
  wishlist: Wishlist;
  customer: CustomerProfile | null;
  bagOpen: boolean;
  setBagOpen: (open: boolean) => void;
  checkoutOpen: boolean;
  setCheckoutOpen: (open: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  wishlistOpen: boolean;
  setWishlistOpen: (open: boolean) => void;
  accountOpen: boolean;
  setAccountOpen: (open: boolean) => void;
  busyVariantId: string | null;
  refreshCart: () => Promise<void>;
  refreshWishlist: () => Promise<void>;
  addToBag: (
    variantId: string,
    quantity?: number,
    productId?: string
  ) => Promise<void>;
  updateBagQty: (variantId: string, quantity: number) => Promise<void>;
  toggleWishlist: (
    productId: string,
    variantId?: string | null
  ) => Promise<void>;
  isWishlisted: (productId: string) => boolean;
  setCustomerSession: (token: string, profile: CustomerProfile) => Promise<void>;
  logoutCustomer: () => void;
}

const EMPTY_CART: Cart = {
  cartId: null,
  items: [],
  subtotalAmount: "0.00",
  totalWeightGrams: 0,
  itemCount: 0,
};

const EMPTY_WISHLIST: Wishlist = {
  wishlistId: null,
  items: [],
};

const StorefrontContext = React.createContext<StorefrontContextValue | null>(
  null
);

export function StorefrontProvider({
  children,
  initialCms = null,
}: {
  children: React.ReactNode;
  initialCms?: CmsBundle | null;
}) {
  const [cms, setCms] = React.useState<CmsBundle | null>(initialCms);
  const [cart, setCart] = React.useState<Cart>(EMPTY_CART);
  const [wishlist, setWishlist] = React.useState<Wishlist>(EMPTY_WISHLIST);
  const [customer, setCustomer] = React.useState<CustomerProfile | null>(null);
  const [bagOpen, setBagOpen] = React.useState(false);
  const [checkoutOpen, setCheckoutOpen] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [wishlistOpen, setWishlistOpen] = React.useState(false);
  const [accountOpen, setAccountOpen] = React.useState(false);
  const [busyVariantId, setBusyVariantId] = React.useState<string | null>(null);

  const refreshCart = React.useCallback(async () => {
    try {
      const data = await apiClient.getCart();
      setCart(data);
    } catch {
      // Keep current cart state on transient error
    }
  }, []);

  const refreshWishlist = React.useCallback(async () => {
    try {
      const data = await apiClient.getWishlist();
      setWishlist(data);
    } catch {
      // Keep current wishlist state on transient error
    }
  }, []);

  React.useEffect(() => {
    getOrCreateSessionToken();
    setCustomer(getStoredCustomerProfile());

    if (!initialCms) {
      apiClient
        .getCmsHome()
        .then(setCms)
        .catch(() => undefined);
    }
    refreshCart();
    refreshWishlist();
  }, [initialCms, refreshCart, refreshWishlist]);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const addToBag = React.useCallback(
    async (variantId: string, quantity = 1, productId?: string) => {
      setBusyVariantId(variantId);
      try {
        const updated = await apiClient.addCartItem(variantId, quantity);
        setCart(updated);
        setBagOpen(true);
        apiClient.trackEvent({
          eventType: "cart_add",
          productId: productId ?? null,
          variantId,
        });
      } finally {
        setBusyVariantId(null);
      }
    },
    []
  );

  const updateBagQty = React.useCallback(
    async (variantId: string, quantity: number) => {
      setBusyVariantId(variantId);
      try {
        const updated = await apiClient.updateCartItem(variantId, quantity);
        setCart(updated);
      } finally {
        setBusyVariantId(null);
      }
    },
    []
  );

  const isWishlisted = React.useCallback(
    (productId: string) =>
      wishlist.items.some((item) => item.productId === productId),
    [wishlist.items]
  );

  const toggleWishlist = React.useCallback(
    async (productId: string, variantId?: string | null) => {
      const exists = wishlist.items.some((i) => i.productId === productId);
      const updated = exists
        ? await apiClient.removeWishlistItem(productId)
        : await apiClient.addWishlistItem(productId, variantId);
      setWishlist(updated);
      if (!exists) {
        apiClient.trackEvent({
          eventType: "wishlist_add",
          productId,
          variantId: variantId ?? null,
        });
      }
    },
    [wishlist.items]
  );

  const setCustomerSession = React.useCallback(
    async (token: string, profile: CustomerProfile) => {
      setStoredCustomerSession(token, profile);
      setCustomer(profile);
      await Promise.all([refreshCart(), refreshWishlist()]);
    },
    [refreshCart, refreshWishlist]
  );

  const logoutCustomer = React.useCallback(() => {
    clearStoredCustomerSession();
    setCustomer(null);
    refreshCart();
    refreshWishlist();
  }, [refreshCart, refreshWishlist]);

  const currencySymbol = cms?.store.currencySymbol ?? "৳";
  const storeName =
    cms?.store.storeName ||
    process.env.NEXT_PUBLIC_STORE_NAME ||
    "Serein Clothing";

  return (
    <StorefrontContext.Provider
      value={{
        cms,
        currencySymbol,
        storeName,
        cart,
        wishlist,
        customer,
        bagOpen,
        setBagOpen,
        checkoutOpen,
        setCheckoutOpen,
        searchOpen,
        setSearchOpen,
        wishlistOpen,
        setWishlistOpen,
        accountOpen,
        setAccountOpen,
        busyVariantId,
        refreshCart,
        refreshWishlist,
        addToBag,
        updateBagQty,
        toggleWishlist,
        isWishlisted,
        setCustomerSession,
        logoutCustomer,
      }}
    >
      {children}
    </StorefrontContext.Provider>
  );
}

export function useStorefront() {
  const ctx = React.useContext(StorefrontContext);
  if (!ctx) {
    throw new Error("useStorefront must be used inside StorefrontProvider");
  }
  return ctx;
}
