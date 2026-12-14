import type {
  AnalyticsEventType,
  Brand,
  Cart,
  Category,
  CmsBundle,
  CustomerProfile,
  ProductDetail,
  ProductListResponse,
  ReserveCheckoutResponse,
  ShippingQuote,
  ShippingZone,
  StaticPage,
  StorefrontPopup,
  SubmitCheckoutPayload,
  SubmitCheckoutResponse,
  WalletSummary,
  Wishlist,
} from "@/types/api-contract";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "/api/v1";
const PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_PUBLISHABLE_KEY ?? "pk_dev_headless_storefront_key";

const SESSION_KEY = "serein_session_token";
const CUSTOMER_TOKEN_KEY = "serein_customer_token";
const CUSTOMER_PROFILE_KEY = "serein_customer_profile";
const RECENT_ORDERS_KEY = "serein_recent_orders";

export interface RecentOrderEntry {
  orderNumber: string;
  phone: string;
  totalAmount: string;
  createdAt: string;
}

export function saveRecentOrder(entry: RecentOrderEntry): void {
  if (typeof window === "undefined") return;
  try {
    const existing = getRecentOrders().filter(
      (o) => o.orderNumber !== entry.orderNumber
    );
    const next = [entry, ...existing].slice(0, 5);
    window.localStorage.setItem(RECENT_ORDERS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

export function getRecentOrders(): RecentOrderEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RecentOrderEntry[]) : [];
  } catch {
    return [];
  }
}

function generateUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function hasStoredSessionOrCustomer(): boolean {
  if (typeof window === "undefined") return false;
  const session = window.localStorage.getItem(SESSION_KEY);
  const customerToken = window.localStorage.getItem(CUSTOMER_TOKEN_KEY);
  return Boolean((session && session.length >= 8) || customerToken);
}

export function getOrCreateSessionToken(): string {
  if (typeof window === "undefined") return "server-ssr-session";
  let token = window.localStorage.getItem(SESSION_KEY);
  if (!token || token.length < 8) {
    token = generateUuid();
    window.localStorage.setItem(SESSION_KEY, token);
  }
  document.cookie = `serein_session=${encodeURIComponent(token)}; path=/; max-age=2592000; SameSite=Lax`;
  return token;
}

export function getStoredCustomerToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(CUSTOMER_TOKEN_KEY);
}

export function setStoredCustomerSession(
  token: string,
  profile: CustomerProfile
): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CUSTOMER_TOKEN_KEY, token);
  window.localStorage.setItem(CUSTOMER_PROFILE_KEY, JSON.stringify(profile));
}

export function getStoredCustomerProfile(): CustomerProfile | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(CUSTOMER_PROFILE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as CustomerProfile;
  } catch {
    return null;
  }
}

export function clearStoredCustomerSession(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(CUSTOMER_TOKEN_KEY);
  window.localStorage.removeItem(CUSTOMER_PROFILE_KEY);
}

export class ApiClientError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
  }
}

async function request<T>(
  path: string,
  options: RequestInit & { isFormData?: boolean } = {}
): Promise<T> {
  const { isFormData, headers: customHeaders, ...rest } = options;
  const headers = new Headers(customHeaders);

  headers.set("x-api-key", PUBLISHABLE_KEY);
  if (typeof window !== "undefined") {
    headers.set("x-session-token", getOrCreateSessionToken());
    const token = getStoredCustomerToken();
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }
  if (!isFormData && !headers.has("Content-Type") && rest.body) {
    headers.set("Content-Type", "application/json");
  }

  const url = `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;
  const res = await fetch(url, {
    ...rest,
    headers,
    cache: rest.cache ?? "no-store",
  });

  const json = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    data?: T;
    error?: { message?: string; code?: string };
  };

  if (!res.ok || json.ok === false) {
    throw new ApiClientError(
      json.error?.message ?? `Request failed (${res.status})`,
      res.status,
      json.error?.code
    );
  }

  return json.data as T;
}

export const apiClient = {
  // CMS & Settings
  getCmsHome: () => request<CmsBundle>("/cms"),
  getPopups: (page?: string) =>
    request<StorefrontPopup[]>(
      `/cms/popups${page ? `?page=${encodeURIComponent(page)}` : ""}`
    ),
  getStaticPage: (slug: string) =>
    request<StaticPage>(`/cms/pages/${encodeURIComponent(slug)}`),

  // Catalog
  getCategories: () => request<Category[]>("/categories"),
  getBrands: () => request<Brand[]>("/brands"),
  getProducts: (params?: {
    category?: string;
    brand?: string;
    q?: string;
    minPrice?: number;
    maxPrice?: number;
    featured?: boolean;
    inStock?: boolean;
    sort?: "newest" | "price_asc" | "price_desc";
    page?: number;
    limit?: number;
  }) => {
    const sp = new URLSearchParams();
    if (params?.category) sp.set("category", params.category);
    if (params?.brand) sp.set("brand", params.brand);
    if (params?.q) sp.set("q", params.q);
    if (params?.minPrice !== undefined) sp.set("min_price", String(params.minPrice));
    if (params?.maxPrice !== undefined) sp.set("max_price", String(params.maxPrice));
    if (params?.featured) sp.set("featured", "true");
    if (params?.inStock) sp.set("in_stock", "true");
    if (params?.sort) sp.set("sort", params.sort);
    if (params?.page) sp.set("page", String(params.page));
    if (params?.limit) sp.set("limit", String(params.limit));
    const qs = sp.toString();
    return request<ProductListResponse>(`/products${qs ? `?${qs}` : ""}`);
  },
  getProductBySlug: (slug: string) =>
    request<
      | { type: "product"; product: ProductDetail }
      | { type: "redirect"; redirect: { oldSlug: string; newSlug: string; httpStatus: number } }
    >(`/products/${encodeURIComponent(slug)}`),
  submitReview: (
    slug: string,
    payload: { reviewerName: string; rating: number; comment?: string }
  ) =>
    request<{ id: string; status: string }>(
      `/products/${encodeURIComponent(slug)}/reviews`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    ),

  // Cart
  getCart: () => request<Cart>("/cart"),
  addCartItem: (variantId: string, quantity = 1) =>
    request<Cart>("/cart", {
      method: "POST",
      body: JSON.stringify({ variantId, quantity }),
    }),
  updateCartItem: (variantId: string, quantity: number) =>
    request<Cart>("/cart", {
      method: "PATCH",
      body: JSON.stringify({ variantId, quantity }),
    }),
  clearCart: () => request<Cart>("/cart", { method: "DELETE" }),

  // Wishlist
  getWishlist: () => request<Wishlist>("/wishlist"),
  addWishlistItem: (productId: string, variantId?: string | null) =>
    request<Wishlist>("/wishlist", {
      method: "POST",
      body: JSON.stringify({ productId, variantId: variantId ?? null }),
    }),
  removeWishlistItem: (productId: string) =>
    request<Wishlist>("/wishlist", {
      method: "DELETE",
      body: JSON.stringify({ productId }),
    }),

  // Customer OTP & Wallet
  requestOtp: (phone: string, purpose: "login" | "wallet_redeem" = "login") =>
    request<{ sent: boolean; expiresInMinutes: number }>("/auth/otp/request", {
      method: "POST",
      body: JSON.stringify({ phone, purpose }),
    }),
  verifyOtp: (phone: string, code: string, name?: string) =>
    request<{ token: string; customer: CustomerProfile }>("/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify({
        phone,
        code,
        name,
        guestSessionToken:
          typeof window !== "undefined" ? getOrCreateSessionToken() : undefined,
      }),
    }),
  getWallet: () => request<WalletSummary>("/wallet"),
  lookupWalletByPhone: (phone: string) =>
    request<{
      phone: string;
      hasBalance: boolean;
      creditBalance: number;
      coinBalance: number;
      coinValueInCurrency: number;
      coinRedemptionValue: number;
    }>("/wallet/lookup", {
      method: "POST",
      body: JSON.stringify({ phone }),
    }),

  // Shipping & Checkout
  getShippingZones: () => request<ShippingZone[]>("/shipping/zones"),
  calculateShipping: (payload: {
    zoneId: string;
    subtotalAmount: number;
    totalWeightGrams?: number;
    rateId?: string;
  }) =>
    request<ShippingQuote>("/shipping/calculate", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  reserveCheckout: (
    checkoutSessionId: string,
    items: Array<{ variantId: string; quantity: number }>
  ) =>
    request<ReserveCheckoutResponse>("/checkout/reserve", {
      method: "POST",
      body: JSON.stringify({ checkoutSessionId, items }),
    }),
  previewCheckout: (payload: { subtotalAmount: number; couponCode?: string }) =>
    request<{
      couponCode: string | null;
      discountAmount: number;
      freeShipping: boolean;
      vatRatePct: number;
      exclusiveVat: number;
    }>("/checkout/preview", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  submitCheckout: (payload: SubmitCheckoutPayload) =>
    request<SubmitCheckoutResponse>("/checkout/submit", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  payOrder: (payload: {
    orderNumber: string;
    phone: string;
    paymentType: "delivery_fee" | "full_online";
    gateway: "bkash" | "nagad" | "card" | "sslcommerz";
  }) =>
    request<{ order: SubmitCheckoutResponse["order"] }>("/checkout/pay", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getMyOrders: () =>
    request<
      Array<{
        id: string;
        orderNumber: string;
        orderStatus: string;
        paymentStatus: string;
        paymentMethod: string;
        totalAmount: string;
        shippingFee: string;
        createdAt: string;
      }>
    >("/orders/my"),

  uploadReturnProof: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<{
      mediaType: "image" | "video";
      url: string;
      sizeBytes: number;
    }>("/returns/proofs", {
      method: "POST",
      body: form,
      isFormData: true,
    });
  },
  submitReturnRequest: (payload: {
    orderId: string;
    requestType: "return" | "exchange";
    reason: string;
    items: Array<{
      orderItemId: string;
      quantity: number;
      restockItem?: boolean;
      exchangeVariantId?: string | null;
    }>;
    proofs?: Array<{
      mediaType: "image" | "video";
      mediaUrl: string;
      fileSizeBytes: number;
    }>;
  }) =>
    request<{ id: string; status: string }>("/returns", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  cancelOrder: (payload: { orderNumber: string; phone: string }) =>
    request<{ orderNumber: string; orderStatus: string }>("/orders/cancel", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  // Analytics Funnel Events
  trackEvent: (payload: {
    eventType: AnalyticsEventType;
    productId?: string | null;
    variantId?: string | null;
    orderId?: string | null;
    utmSource?: string | null;
  }) => {
    if (typeof window === "undefined") return Promise.resolve();
    const sessionId = getOrCreateSessionToken();
    return request<{ accepted: number }>("/events", {
      method: "POST",
      body: JSON.stringify({
        ...payload,
        sessionId,
      }),
    }).catch(() => undefined);
  },
};
