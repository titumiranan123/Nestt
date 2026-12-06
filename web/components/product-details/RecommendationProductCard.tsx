"use client";

import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { trackRecommendationEvent, type RecommendationPlacement } from "@/lib/recommendation-events";

export function RecommendationProductCard({ placement, children }: { placement?: RecommendationPlacement; children: ReactNode }) {
  const article = useRef<HTMLDivElement>(null);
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

  return <div ref={article} className="flex min-w-0 snap-start flex-col [&>article]:flex-1" onClick={(event) => {
    if (!placement || !(event.target as Element).closest("a[href]")) return;
    recordImpression();
    trackRecommendationEvent({ ...placement, kind: "click" });
  }}>{children}</div>;
}
