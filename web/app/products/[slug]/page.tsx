import { cache, Suspense } from "react";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { ProductDetailsPage } from "@/components/product-details/ProductDetailsPage";
import { ProductSimilarSection } from "@/components/product-details/ProductSimilarSection";
import type { ProductDetail } from "@/lib/catalog";
import { renderClientHeaders } from "@/lib/backend-context";
import {
  isRecommendationSession, recommendationAnalyticsKey, recommendationCohort, recommendationSessionCookie,
  similarProductCategoryInRollout, similarProductRecommendationsEnabled,
} from "@/lib/recommendation-rollout";

const getProduct = cache(async (slug: string): Promise<ProductDetail> => {
  const backend = process.env.BACKEND_API_URL?.replace(/\/+$/, "");
  if (!backend) throw new Error("Product service is not configured");
  const response = await fetch(`${backend}/products/${encodeURIComponent(slug)}`, {
    cache: "no-store",
    headers: await renderClientHeaders(),
    signal: AbortSignal.timeout(10_000),
  });
  if (response.status === 404) notFound();
  if (!response.ok) throw new Error("Product service is unavailable");
  return response.json();
});

export async function generateMetadata({ params }: PageProps<"/products/[slug]">) {
  const { slug } = await params;
  const product = await getProduct(slug);
  return { title: product.name, description: product.description ?? undefined };
}

export default function Page({ params }: PageProps<"/products/[slug]">) {
  return (
    <div className="min-h-dvh bg-white">
      <Suspense fallback={<p className="py-20 text-center text-sm">Loading product…</p>}>
        <ProductContent params={params} />
      </Suspense>
    </div>
  );
}

async function ProductContent({ params }: Pick<PageProps<"/products/[slug]">, "params">) {
  const { slug } = await params;
  const {
    id, name, description, features, careItems, category, brand, specification, isPriceOnRequest, isNewArrival, isBestSeller,
    assemblyRequired, assemblyDuration, assemblyPdfUrl,
    avgRating, totalReviews, guaranteeDays, guaranteeLabel, guaranteeUrl, pairSources, variants,
  } = await getProduct(slug);
  const product: ProductDetail = {
    id, name, slug, description, features, careItems, category, brand, specification, isPriceOnRequest, isNewArrival, isBestSeller,
    assemblyRequired, assemblyDuration, assemblyPdfUrl,
    avgRating, totalReviews, guaranteeDays, guaranteeLabel, guaranteeUrl, pairSources,
    variants: variants?.map(({
      id, name, price, isDefault, stockQty, stockStatus, media, variantOptions,
      description, features, specification, arAsset,
    }) => ({
      id, name, price, isDefault, stockQty, stockStatus, description, features, specification, arAsset,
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
