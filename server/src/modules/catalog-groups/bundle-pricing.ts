type PriceInput = number | string | null | undefined;

export type BundlePricingInput = {
  originalPrice?: PriceInput;
  bundlePrice?: PriceInput;
  saleBundlePrice?: PriceInput;
  saleStartAt?: Date | string | null;
  saleEndAt?: Date | string | null;
  isOnSale?: boolean | null;
};

export type BundlePricingResult = {
  originalPrice: number;
  bundlePrice: number;
  saleBundlePrice: number | null;
  effectivePrice: number;
  savings: number;
  discountPercent: number;
  saleActive: boolean;
};

const toNumber = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const toOptionalNumber = (value: unknown) => {
  if (value === null || value === undefined || value === '') return null;

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const toDate = (value: unknown) => {
  if (!value) return null;
  if (value instanceof Date)
    return Number.isNaN(value.getTime()) ? null : value;

  const parsed = new Date(value as string | number);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

/**
 * Effective Price Model
 * - saleBundlePrice only wins when the sale is actually active.
 * - discountPercent and savings are always derived from the effective price
 *   instead of trusting a stored bundlePrice-only discount.
 */
export function resolveBundlePricing(
  input: BundlePricingInput,
  now = new Date(),
): BundlePricingResult {
  const originalPrice = Math.max(0, toNumber(input.originalPrice));
  const bundlePrice = Math.max(0, toNumber(input.bundlePrice));
  const saleBundlePrice = toOptionalNumber(input.saleBundlePrice);
  const saleStartAt = toDate(input.saleStartAt);
  const saleEndAt = toDate(input.saleEndAt);
  const saleActive =
    input.isOnSale === true &&
    saleBundlePrice !== null &&
    (saleStartAt === null || saleStartAt <= now) &&
    (saleEndAt === null || saleEndAt >= now);

  const effectivePrice =
    saleActive && saleBundlePrice !== null ? saleBundlePrice : bundlePrice;
  const savings = Math.max(originalPrice - effectivePrice, 0);
  const discountPercent =
    originalPrice > 0
      ? Math.max(0, Number(((savings / originalPrice) * 100).toFixed(2)))
      : 0;

  return {
    originalPrice,
    bundlePrice,
    saleBundlePrice,
    effectivePrice: Number(effectivePrice.toFixed(2)),
    savings: Number(savings.toFixed(2)),
    discountPercent,
    saleActive,
  };
}
