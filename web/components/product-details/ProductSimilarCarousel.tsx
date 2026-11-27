import { useId, type ReactNode } from "react";
import { HomePageRecommendedCarousel } from "@/components/home-page/HomePageRecommendedCarousel";

export function ProductSimilarCarousel({ children }: { children: ReactNode }) {
  const id = useId();
  const headingId = `similar-products-title-${id}`;
  const railId = `similar-products-rail-${id}`;

  return (
    <section id="similar-products" aria-labelledby={headingId} className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6">
      <HomePageRecommendedCarousel title="Similar Product for You" headingId={headingId} railId={railId}>
        {children}
      </HomePageRecommendedCarousel>
    </section>
  );
}
