import type { Prisma } from '@prisma/client';

export const RECOMMENDATION_RULE_VERSION = 'similar-products-v1';
export const RECOMMENDATION_LIMIT = 4;
const PRICE_BAND_PERCENT = 25;

const attributeRules = [
  { slug: 'configuration', points: 25, reason: 'SAME_CONFIGURATION' },
  { slug: 'material', points: 20, reason: 'SAME_MATERIAL' },
  { slug: 'finish', points: 10, reason: 'SAME_FINISH' },
] as const;

export type RecommendationAttribute = (typeof attributeRules)[number]['slug'] | 'room';
export const recommendationAttributes = [...attributeRules.map(({ slug }) => slug), 'room'] as const;

export type VariantOption = { attributeId: string; attributeOptionId: string };
export type RecommendationReference = {
  options: Partial<Record<RecommendationAttribute, VariantOption>>;
  price: Prisma.Decimal | null;
};

export type RecommendationVariant = {
  id: string;
  productId: string;
  sortOrder: number;
  isDefault: boolean;
  price: Prisma.Decimal;
  variantOptions: VariantOption[];
};

type CategoryReason = 'SAME_CATEGORY' | 'SIBLING_CATEGORY_SAME_ROOM';
type ScoreReason = (typeof attributeRules)[number]['reason'] | 'SIMILAR_PRICE';

export type RankedVariant = {
  variant: RecommendationVariant;
  score: number;
  priceGap: Prisma.Decimal | null;
  reasonCodes: [CategoryReason, ...ScoreReason[]];
};

export function scoreVariant(
  variant: RecommendationVariant,
  reference: RecommendationReference,
  categoryReason: CategoryReason,
): RankedVariant {
  const reasonCodes: RankedVariant['reasonCodes'] = [categoryReason];
  let score = 0;

  for (const { slug, points, reason } of attributeRules) {
    const option = reference.options[slug];
    if (option && variant.variantOptions.some(({ attributeId, attributeOptionId }) =>
      attributeId === option.attributeId && attributeOptionId === option.attributeOptionId)) {
      score += points;
      reasonCodes.push(reason);
    }
  }

  const priceGap = reference.price === null ? null : variant.price.minus(reference.price).abs();
  if (priceGap && reference.price && priceGap.times(100).lte(reference.price.times(PRICE_BAND_PERCENT))) {
    score += 15;
    reasonCodes.push('SIMILAR_PRICE');
  }

  return { variant, score, priceGap, reasonCodes };
}

function compareScore(a: RankedVariant, b: RankedVariant) {
  return b.score - a.score ||
    (a.priceGap && b.priceGap ? a.priceGap.comparedTo(b.priceGap) : 0);
}

function compareVariants(a: RankedVariant, b: RankedVariant) {
  return compareScore(a, b) ||
    Number(b.variant.isDefault) - Number(a.variant.isDefault) ||
    a.variant.sortOrder - b.variant.sortOrder ||
    a.variant.id.localeCompare(b.variant.id);
}

export function bestProducts(scoredVariants: RankedVariant[], limit: number) {
  const bestByProduct = new Map<string, RankedVariant>();
  for (const candidate of scoredVariants) {
    const existing = bestByProduct.get(candidate.variant.productId);
    if (!existing || compareVariants(candidate, existing) < 0) {
      bestByProduct.set(candidate.variant.productId, candidate);
    }
  }
  return [...bestByProduct.values()]
    .sort((a, b) => compareScore(a, b) || a.variant.productId.localeCompare(b.variant.productId))
    .slice(0, limit);
}
