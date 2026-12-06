import { useId, type ReactNode } from "react";
import { HomePageRecommendedCarousel } from "@/components/home-page/HomePageRecommendedCarousel";

export function ProductSimilarCarousel({ children }: { children: ReactNode }) {
  const id = useId();
  const headingId = `similar-products-title-${id}`;
  const railId = `similar-products-rail-${id}`;

  return (
    <section id="similar-products" aria-labelledby={headingId} className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 [&_article_h3]:text-sm [&_article_h3]:leading-5 [&_article_p]:text-base [&_article_p]:leading-6 sm:[&_article_h3]:text-lg sm:[&_article_h3]:leading-6 sm:[&_article_p]:text-xl sm:[&_article_p]:leading-7">
      <HomePageRecommendedCarousel title="Similar Product for You" headingId={headingId} railId={railId} titleClassName="tracking-[-0.035em] max-sm:text-[23px] max-sm:leading-[1.2]">
        {children}
      </HomePageRecommendedCarousel>
    </section>
  );
}
