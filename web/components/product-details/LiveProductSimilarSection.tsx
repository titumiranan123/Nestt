"use client";

import { useEffect, useState } from "react";
import { HomePageWishlistButton } from "@/components/home-page/HomePageWishlistButton";
import { money } from "@/lib/account/data";
import { catalogImageUrl } from "@/lib/catalog";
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
        <RecommendationProductCard
          key={item.productId}
          placement={recommendationTracking ? {
            productId, variantId: item.variantId, rank: index + 1, ruleVersion: result.ruleVersion,
          } : undefined}
          title={item.name}
          href={`/products/${encodeURIComponent(item.slug)}?variant=${encodeURIComponent(item.variantId)}`}
          image={catalogImageUrl(item.image?.url)}
          imageAlt={item.image?.alt ?? ""}
          has3d={item.hasAr}
          hasAr={item.hasAr}
          isNewArrival={item.isNewArrival}
          isBestSeller={item.isBestSeller}
          rating={Number(item.avgRating)}
          reviews={item.totalReviews}
          price={money(Number(item.price)).replace("৳", "৳ ")}
          detail={item.variantName}
          finishes={[]}
        >
          <div className="pointer-events-none absolute inset-x-2.5 top-2.5 z-10 sm:inset-x-[13px] sm:top-[13px] [&_button]:pointer-events-auto">
            <HomePageWishlistButton variantId={item.variantId} productName={item.name} />
          </div>
        </RecommendationProductCard>
      ))}
    </ProductSimilarCarousel>
  );
}
