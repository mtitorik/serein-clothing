export interface StorefrontStoreSettings {
  storeName: string;
  logoUrl?: string | null;
  currencyCode: string;
  currencySymbol: string;
  requirePrepaidDeliveryFee: boolean;
  refundsEnabled: boolean;
  returnWindowDays: number;
  maintenanceMode?: boolean;
  maintenanceMessage?: string | null;
}

export interface NavigationMenuItem {
  id: string;
  location: "header" | "footer" | string;
  label: string;
  urlOrPath: string;
  sortOrder: number;
  isActive: boolean;
}

export interface HeroSlide {
  id: string;
  title: string;
  subtitle: string | null;
  desktopImageUrl: string;
  mobileImageUrl: string | null;
  ctaLabel: string | null;
  ctaUrl: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface CmsBanner {
  id: string;
  slotKey: string;
  title: string;
  imageUrl: string;
  targetUrl: string | null;
  sortOrder?: number;
  isActive: boolean;
}

export interface CmsBundle {
  store: StorefrontStoreSettings;
  menus: {
    header: NavigationMenuItem[];
    footer: NavigationMenuItem[];
  };
  heroSlides: HeroSlide[];
  banners: CmsBanner[];
  popups?: StorefrontPopup[];
}

export interface StaticPage {
  id: string;
  slug: string;
  title: string;
  contentHtml: string;
  seoTitle: string | null;
  seoDescription: string | null;
  isPublished: boolean;
}

export interface StorefrontPopup {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string | null;
  ctaLabel: string | null;
  ctaUrl: string | null;
  couponCode: string | null;
  triggerType: string;
  triggerValue: number;
  frequency: string;
  targetPage: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  isActive: boolean;
}

export interface ProductVariant {
  id: string;
  sku: string;
  optionValues: Record<string, string>;
  price: string;
  compareAtPrice: string | null;
  weightGrams?: number;
  imageUrl: string | null;
  isPreorder: boolean;
  availableQty: number;
}

export interface ProductListItem {
  id: string;
  title: string;
  slug: string;
  basePrice: string;
  compareAtPrice: string | null;
  isPreorder: boolean;
  isFeatured: boolean;
  ogImageUrl: string | null;
  inStock: boolean;
  sellableStock: number;
  variants: ProductVariant[];
}

export interface ProductListResponse {
  items: ProductListItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ProductReview {
  id: string;
  reviewerName: string;
  rating: number;
  comment: string | null;
  createdAt: string;
}

export interface ProductDetail {
  id: string;
  title: string;
  slug: string;
  descriptionHtml: string | null;
  basePrice: string;
  compareAtPrice: string | null;
  isPreorder: boolean;
  isFeatured: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  ogImageUrl: string | null;
  options: Array<{ name: string; values: string[] }>;
  variants: ProductVariant[];
  specs: Array<{ key: string; value: string }>;
  reviews: {
    count: number;
    averageRating: number | null;
    items: ProductReview[];
  };
}

export interface CartItem {
  id: string;
  variantId: string;
  productId: string;
  productTitle: string;
  productSlug: string;
  sku: string;
  optionValues: Record<string, string>;
  unitPrice: string;
  lineTotal: string;
  quantity: number;
  weightGrams: number;
  imageUrl: string | null;
  isPreorder: boolean;
  availableQty: number;
}

export interface Cart {
  cartId: string | null;
  items: CartItem[];
  subtotalAmount: string;
  totalWeightGrams: number;
  itemCount: number;
}

export interface WishlistItem {
  id: string;
  productId: string;
  variantId: string | null;
  title: string;
  slug: string;
  basePrice: string;
  ogImageUrl: string | null;
  createdAt: string;
}

export interface Wishlist {
  wishlistId: string | null;
  items: WishlistItem[];
}

export interface CustomerProfile {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  isVerified: boolean;
}

export interface WalletTransaction {
  id: string;
  currencyType: "credit" | "coin";
  deltaAmount: string;
  balanceAfter: string;
  reasonType: string;
  note: string | null;
  createdAt: string;
}

export interface WalletSummary {
  phone: string;
  creditBalance: number;
  coinBalance: number;
  coinValueInCurrency: number;
  coinRedemptionValue: number;
  transactions: WalletTransaction[];
}

export interface ShippingRate {
  id: string;
  zoneId: string;
  name: string;
  rateType: "flat" | "weight_tiered" | "free_above";
  baseFee: string;
  freeAboveAmount: string | null;
  isActive: boolean;
}

export interface ShippingZone {
  id: string;
  name: string;
  regionsJson: string[];
  isActive: boolean;
  rates: ShippingRate[];
}

export interface ShippingQuote {
  zoneId: string;
  rateId: string;
  rateName: string;
  shippingFee: string | number;
  isFreeShipping: boolean;
}

export interface ReserveCheckoutResponse {
  checkoutSessionId: string;
  expiresAt: string;
  reservationMinutes: number;
  reservedCount: number;
}

export interface SubmitCheckoutPayload {
  checkoutSessionId?: string;
  idempotencyKey?: string;
  couponCode?: string;
  customerName: string;
  customerPhone: string;
  shippingZoneId: string;
  shippingRateId?: string;
  shippingAddress: {
    recipientName: string;
    phone: string;
    addressLine: string;
    city?: string;
    area?: string;
    postalCode?: string;
    notes?: string;
  };
  items: Array<{ variantId: string; quantity: number }>;
  paymentMethod: "cod" | "online" | "hybrid";
  walletCreditToUse?: number;
  coinsToRedeem?: number;
  walletOtpCode?: string;
}

export interface SubmitCheckoutResponse {
  order: {
    id: string;
    orderNumber: string;
    orderStatus: string;
    paymentStatus: string;
    totalAmount: string;
    shippingFee: string;
    walletCreditUsed: string;
    coinsRedeemed: number;
    coinDiscountAmount: string;
    reservationExpiresAt: string | null;
  };
  requiresPrepaidDelivery: boolean;
}

export type AnalyticsEventType =
  | "product_impression"
  | "product_view"
  | "wishlist_add"
  | "cart_add"
  | "checkout_start"
  | "purchase";
