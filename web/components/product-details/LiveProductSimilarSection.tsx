"use client";

import { useEffect, useState } from "react";
import { PopularPickCard } from "@/components/home-page/PopularPickCard";
import type { ProductRecommendations } from "@/lib/public-recommendations";
import { trackRecommendationEvent } from "@/lib/recommendation-events";
import { RecommendationProductCard } from "./RecommendationProductCard";
import { ProductSimilarCarousel } from "./ProductSimilarCarousel";

export function LiveProductSimilarSection({ productId, slug, variantId, recommendationTracking }: {
  productId: string; slug: string; variantId?: string; recommendationTracking: boolean;
}) {
  const [result, setResult] = useState<ProductRecommendations | null>(null);

  useEffect(() => {
    const request = new AbortController();
    const query = variantId ? `?variantId=${encodeURIComponent(variantId)}` : "";

    async function load() {
      const started = performance.now();
      let outcome: "ok" | "empty" | "error" | "timeout" = "error";
      try {
        const response = await fetch(`/api/products/${encodeURIComponent(slug)}/recommendations${query}`, {
          cache: "no-store",
          signal: request.signal,
        });
        if (!response.ok) {
          if (response.status === 504) outcome = "timeout";
          return;
        }
        const data: ProductRecommendations = await response.json();
        outcome = data.items.length ? "ok" : "empty";
        if (!request.signal.aborted) setResult(data);
      } catch {
        // The product page remains usable while recommendations are unavailable.
      } finally {
        if (recommendationTracking && !request.signal.aborted) {
          trackRecommendationEvent({
            kind: "request", productId, outcome, durationMs: Math.min(30_000, Math.round(performance.now() - started)),
          });
        }
      }
    }

    void load();
    return () => request.abort();
  }, [productId, slug, variantId, recommendationTracking]);

  if (!result?.items.length) return null;

  return (
    <ProductSimilarCarousel>
      {result.items.map((item, index) => (
        <RecommendationProductCard key={item.productId} placement={recommendationTracking ? {
          productId, variantId: item.variantId, rank: index + 1, ruleVersion: result.ruleVersion,
        } : undefined}>
          <PopularPickCard name={item.name} slug={item.slug}
            initialVariant={{ id: item.variantId, slug: item.variantSlug, name: item.variantName, price: item.price, media: item.image ? [item.image] : [] }}
            colors={[]} hasAr={item.hasAr} isNewArrival={item.isNewArrival} isBestSeller={item.isBestSeller} />
        </RecommendationProductCard>
      ))}
    </ProductSimilarCarousel>
  );
}
