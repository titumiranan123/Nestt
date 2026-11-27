export const recommendationSessionCookie = "nestt_similar_products_session";
export const recommendationSessionSeconds = 30 * 60;

export function similarProductRecommendationsEnabled() {
  return process.env.SIMILAR_PRODUCTS_ENABLED === "true";
}

export function similarProductCategoryInRollout(categorySlug?: string) {
  const configured = process.env.SIMILAR_PRODUCTS_ROLLOUT_CATEGORIES;
  if (configured === undefined) return true;
  return !!categorySlug && configured.split(",").some((slug) => slug.trim() === categorySlug);
}

export function isRecommendationSession(value: string | undefined): value is string {
  return !!value && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value);
}

export function recommendationCohort(sessionId?: string): "control" | "treatment" {
  if (!similarProductRecommendationsEnabled()) return "control";
  const setting = process.env.SIMILAR_PRODUCTS_ROLLOUT_PERCENT ?? "100";
  const percent = /^\d{1,3}$/.test(setting) ? Number(setting) : 0;
  if (percent === 100) return "treatment";
  if (percent < 1 || percent > 100 || !isRecommendationSession(sessionId)) return "control";
  const bucket = Number.parseInt(sessionId.slice(0, 8), 16) / 0x100000000;
  return bucket * 100 < percent ? "treatment" : "control";
}

export function recommendationAnalyticsKey() {
  const key = process.env.SIMILAR_PRODUCTS_ANALYTICS_KEY;
  return similarProductRecommendationsEnabled() && key && key.length >= 32 ? key : undefined;
}
