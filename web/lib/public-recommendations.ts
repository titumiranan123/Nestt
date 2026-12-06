import "server-only";
import type { ProductBadgeFlags } from "./catalog";

type RecommendationCard = ProductBadgeFlags & {
  productId: string;
  slug: string;
  name: string;
  category: { name: string };
  avgRating: string | null;
  totalReviews: number;
  variantId: string;
  variantSlug?: string;
  variantName: string;
  price: string;
  image: { url: string; alt: string | null } | null;
  hasAr: boolean;
};

export type ProductRecommendations = {
  ruleVersion: string;
  items: RecommendationCard[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCard(value: unknown): value is RecommendationCard {
  if (!isRecord(value)) return false;
  const { productId, slug, name, category, avgRating, totalReviews, variantId, variantName, price, image, hasAr, isNewArrival, isBestSeller } = value;
  return typeof productId === "string" && typeof slug === "string" && typeof name === "string" &&
    isRecord(category) && typeof category.name === "string" &&
    (avgRating === null || typeof avgRating === "string") && typeof totalReviews === "number" &&
    (isNewArrival === undefined || typeof isNewArrival === "boolean") &&
    (isBestSeller === undefined || typeof isBestSeller === "boolean") &&
    typeof variantId === "string" && typeof variantName === "string" &&
    typeof price === "string" && /^\d+\.\d{2}$/.test(price) &&
    (image === null || (isRecord(image) && typeof image.url === "string" &&
      (image.alt === null || typeof image.alt === "string"))) &&
    typeof hasAr === "boolean";
}

export function isProductRecommendations(value: unknown): value is ProductRecommendations {
  return isRecord(value) && typeof value.ruleVersion === "string" &&
    Array.isArray(value.items) && value.items.length <= 4 && value.items.every(isCard);
}
