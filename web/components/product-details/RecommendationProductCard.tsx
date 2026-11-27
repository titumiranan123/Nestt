"use client";

import { useCallback, useEffect, useRef, type ComponentProps } from "react";
import { StorefrontProductCard } from "@/components/shared/StorefrontProductCard";
import { trackRecommendationEvent, type RecommendationPlacement } from "@/lib/recommendation-events";

type CardProps = Omit<ComponentProps<typeof StorefrontProductCard>, "cardRef" | "onLinkClick">;

export function RecommendationProductCard({ placement, ...card }: CardProps & { placement?: RecommendationPlacement }) {
  const article = useRef<HTMLElement>(null);
  const seen = useRef(false);
  const recordImpression = useCallback(() => {
    if (!placement || seen.current) return;
    seen.current = true;
    trackRecommendationEvent({ ...placement, kind: "impression" });
  }, [placement]);

  useEffect(() => {
    const card = article.current;
    if (!placement || !card || seen.current || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.intersectionRatio >= 0.5)) {
        recordImpression();
        observer.disconnect();
      }
    }, { threshold: 0.5 });
    observer.observe(card);
    return () => observer.disconnect();
  }, [placement, recordImpression]);

  return <StorefrontProductCard {...card} cardRef={article} onLinkClick={placement ? () => {
    recordImpression();
    trackRecommendationEvent({ ...placement, kind: "click" });
  } : undefined} />;
}
