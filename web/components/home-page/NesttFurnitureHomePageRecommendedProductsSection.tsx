import Link from "next/link";
import { StorefrontCardSampleHeart, StorefrontProductCard } from "@/components/shared/StorefrontProductCard";
import { loadPublicPopularPicks } from "@/lib/public-products";
import { recommendedSlots } from "./home-page-product-cards";
import { HomePagePopularPickCard } from "./HomePagePopularPickCard";
import { HomePageRecommendedCarousel } from "./HomePageRecommendedCarousel";

export async function NesttFurnitureHomePageRecommendedProductsSection({ designPreview }: { designPreview: boolean }) {
  const products = designPreview ? [] : await loadPublicPopularPicks();

  if (!designPreview && !products.length) {
    return (
      <div id="recommended" className="mx-auto max-w-[1392px] px-5 py-8 sm:px-6">
        <Link href="/products" className="text-sm font-semibold text-[#a93917] underline underline-offset-4">
          Browse all furniture
        </Link>
      </div>
    );
  }

  return (
    <section className="bg-white px-5 py-12 sm:px-6" id="recommended" aria-labelledby="recommended-title">
      <div className="mx-auto max-w-[1392px]">
        <HomePageRecommendedCarousel title={designPreview ? "Recommended for You" : "Popular Picks"}
          eyebrow={designPreview ? "RECOMMENDED PICKS" : ""} controlsLabel={designPreview ? "recommended products" : "popular picks"}>
          {designPreview ? recommendedSlots.map((slot) => (
            <StorefrontProductCard key={slot.image} title={slot.name} href={`/products?category=${encodeURIComponent(slot.category)}`}
              image={slot.image} cropDesignImage has3d hasAr={slot.previewAr} accent={slot.accent}
              tag={slot.tag} rating={slot.previewRating} reviews={slot.previewReviews}
              price={slot.previewPrice} detail={slot.detail}
              finishes={slot.previewSwatches.map((color) => [color, "Design finish"] as const)}>
              <StorefrontCardSampleHeart />
            </StorefrontProductCard>
          )) : products.map((product) => <HomePagePopularPickCard key={product.id} product={product} />)}
        </HomePageRecommendedCarousel>
      </div>
    </section>
  );
}
