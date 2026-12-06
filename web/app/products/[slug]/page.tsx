import { SiteLoadingSignal } from "@/components/shared/SiteProgress";
import { cache, Suspense } from "react";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { NotFoundPage } from "@/components/not-found/NotFoundPage";
import { ProductDetailsPage } from "@/components/product-details/ProductDetailsPage";
import { ProductSimilarSection } from "@/components/product-details/ProductSimilarSection";
import type { ProductDetail } from "@/lib/catalog";
import { renderClientHeaders } from "@/lib/backend-context";
import {
  isRecommendationSession, recommendationAnalyticsKey, recommendationCohort, recommendationSessionCookie,
  similarProductCategoryInRollout, similarProductRecommendationsEnabled,
} from "@/lib/recommendation-rollout";

type ProductResult = { status: "found"; product: ProductDetail } | { status: "missing" } | { status: "unavailable" };

const getProduct = cache(async (slug: string): Promise<ProductResult> => {
  const backend = process.env.BACKEND_API_URL?.replace(/\/+$/, "");
  if (!backend) return { status: "unavailable" };
  try {
    const options = {
      cache: "no-store",
      headers: await renderClientHeaders(),
      signal: AbortSignal.timeout(10_000),
    } as const;
    let response = await fetch(`${backend}/products/variants/${encodeURIComponent(slug)}`, options);
    if (response.status === 404) response = await fetch(`${backend}/products/${encodeURIComponent(slug)}`, options);
    if (response.status === 404) return { status: "missing" };
    if (!response.ok) return { status: "unavailable" };
    return { status: "found", product: await response.json() as ProductDetail };
  } catch {
    return { status: "unavailable" };
  }
});

export async function generateMetadata({ params }: PageProps<"/products/[slug]">) {
  const { slug } = await params;
  const result = await getProduct(slug);
  if (result.status !== "found") return { title: result.status === "missing" ? "Product not found | Nestt" : "Product temporarily unavailable | Nestt" };
  return { title: result.product.name, description: result.product.description ?? undefined };
}

export default function Page({ params }: PageProps<"/products/[slug]">) {
  return (
    <div className="min-h-dvh bg-white">
      <Suspense fallback={<SiteLoadingSignal />}>
        <ProductContent params={params} />
      </Suspense>
    </div>
  );
}

async function ProductContent({ params }: Pick<PageProps<"/products/[slug]">, "params">) {
  const { slug } = await params;
  const result = await getProduct(slug);
  if (result.status === "missing") notFound();
  if (result.status === "unavailable") return <NotFoundPage kind="unavailable" />;
  const {
    id, name, description, features, careItems, category, brand, specification, isPriceOnRequest, isNewArrival, isBestSeller,
    assemblyRequired, assemblyDuration, assemblyPdfUrl,
    avgRating, totalReviews, guaranteeDays, guaranteeLabel, guaranteeUrl, pairSources, variants,
  } = result.product;
  const product: ProductDetail = {
    id, name, slug: result.product.slug, description, features, careItems, category, brand, specification, isPriceOnRequest, isNewArrival, isBestSeller,
    assemblyRequired, assemblyDuration, assemblyPdfUrl,
    avgRating, totalReviews, guaranteeDays, guaranteeLabel, guaranteeUrl, pairSources,
    variants: variants?.map(({
      id, name, slug, price, isDefault, stockQty, stockStatus, media, variantOptions,
      description, features, specification, arAsset,
    }) => ({
      id, name, slug, price, isDefault, stockQty, stockStatus, description, features, specification, arAsset,
      media: media?.map(({ url, alt, isPrimary, type }) => ({ url, alt, isPrimary, type })),
      variantOptions: variantOptions?.map(({
        attributeId, attributeOptionId, attributeName, displayValue, displayImage, swatch,
      }) => ({ attributeId, attributeOptionId, attributeName, displayValue, displayImage, swatch })),
    })),
  };
  const sessionId = similarProductRecommendationsEnabled()
    ? (await cookies()).get(recommendationSessionCookie)?.value
    : undefined;
  const categoryInRollout = similarProductCategoryInRollout(category?.slug);
  const recommendationsEnabled = categoryInRollout && recommendationCohort(sessionId) === "treatment";
  const recommendationTracking = !!recommendationAnalyticsKey() && isRecommendationSession(sessionId);
  return <ProductDetailsPage key={product.id} product={product} recommendationsEnabled={recommendationsEnabled}
    recommendationTracking={recommendationTracking}
    similarProducts={recommendationsEnabled ? undefined : (
      <Suspense><ProductSimilarSection product={product} recommendationTracking={categoryInRollout && recommendationTracking} /></Suspense>
    )} />;
}
