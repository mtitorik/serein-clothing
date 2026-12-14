export interface BannerSlotDefinition {
  key: BannerSlotKey;
  label: string;
  description: string;
  aspectHint: string;
}

export type BannerSlotKey =
  | "home_top"
  | "home_after_hero"
  | "home_mid"
  | "home_bottom"
  | "collection_top";

export const BANNER_SLOTS: BannerSlotDefinition[] = [
  {
    key: "home_top",
    label: "Homepage: Top (Above Hero)",
    description: "Wide promo banner above the main hero campaign.",
    aspectHint: "Recommended wide 21:6 or 16:5",
  },
  {
    key: "home_after_hero",
    label: "Homepage: Below Hero",
    description: "Editorial banner right under the hero section.",
    aspectHint: "Recommended wide 16:6",
  },
  {
    key: "home_mid",
    label: "Homepage: Middle (Above Products)",
    description: "Between Shop by Collection and Featured Silhouettes.",
    aspectHint: "Recommended wide 16:6",
  },
  {
    key: "home_bottom",
    label: "Homepage: Bottom Spotlight",
    description: "Two-column editorial spotlight at the bottom of the homepage.",
    aspectHint: "Recommended 16:10",
  },
  {
    key: "collection_top",
    label: "Collection Pages: Top Banner",
    description: "Shown at the top of collection & category pages.",
    aspectHint: "Recommended wide 21:6",
  },
];

const LEGACY_SLOT_ALIASES: Record<string, BannerSlotKey> = {
  home_top_banner: "home_bottom",
  home_mid_banner: "home_mid",
  home_spotlight: "home_bottom",
  home_promo: "home_top",
};

const VALID_SLOT_KEYS = new Set<string>(BANNER_SLOTS.map((s) => s.key));

export function normalizeBannerSlotKey(slotKey: string): BannerSlotKey {
  const mapped = LEGACY_SLOT_ALIASES[slotKey] ?? slotKey;
  return VALID_SLOT_KEYS.has(mapped) ? (mapped as BannerSlotKey) : "home_bottom";
}

export function getBannerSlotLabel(slotKey: string): string {
  const normalized = normalizeBannerSlotKey(slotKey);
  return BANNER_SLOTS.find((s) => s.key === normalized)?.label ?? slotKey;
}

export function getBannersForSlot<
  T extends { slotKey: string; sortOrder?: number }
>(banners: T[] | undefined | null, slotKey: BannerSlotKey): T[] {
  if (!banners || banners.length === 0) return [];
  return banners
    .filter((b) => normalizeBannerSlotKey(b.slotKey) === slotKey)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}
