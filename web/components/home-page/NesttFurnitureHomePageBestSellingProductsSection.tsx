import { NewProductCard } from "@/components/shared/NewProductCard";
import { loadPublicPopularPicks } from "@/lib/public-products";
import { recommendedSlots } from "./home-page-product-cards";
import { HomePagePopularPickCard } from "./HomePagePopularPickCard";
import { HomePageRecommendedCarousel } from "./HomePageRecommendedCarousel";

export async function NesttFurnitureHomePageBestSellingProductsSection({ designPreview }: { designPreview: boolean }) {
  const bestsellers = designPreview ? [] : (await loadPublicPopularPicks()).filter(({ source }) => source === "sales");
  if (!designPreview && !bestsellers.length) return null;

  return (
    <section id="best-selling-products" aria-labelledby="best-selling-title" className="bg-white px-5 py-12 sm:px-6">
      <div className="mx-auto max-w-[1392px]">
        <HomePageRecommendedCarousel title="Best Selling Products" headingId="best-selling-title" railId="best-selling-rail"
          eyebrow="BEST SELLERS" controlsLabel="best selling products" titleClassName="[font-variation-settings:normal]">
          {designPreview ? recommendedSlots.map((slot) => (
            <NewProductCard key={slot.name} title={slot.name} href={`/products?category=${encodeURIComponent(slot.category)}`}
              image={slot.image} cropDesignImage has3d hasAr={slot.previewAr}
              tag={slot.tag} tagStyle={slot.bestsellerTagStyle}
              rating={slot.previewRating} reviews={slot.previewReviews} price={slot.previewPrice} detail={slot.detail}
              finishes={slot.previewSwatches.map((color) => [color, "Design finish"] as const)} showWishlistPreview />
          )) : bestsellers.map((product) => <HomePagePopularPickCard key={product.id} product={product} />)}
        </HomePageRecommendedCarousel>
      </div>
    </section>
  );
}
