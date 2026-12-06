import Link from "next/link";
import { loadPublicAttributes, loadPublicPopularPicks, loadPublicProducts } from "@/lib/public-products";
import { recommendedSlots } from "./home-page-product-cards";
import { HomePagePopularPickCard } from "./HomePagePopularPickCard";
import { HomePageRecommendedCarousel } from "./HomePageRecommendedCarousel";
import { PopularPickCard } from "./PopularPickCard";

export async function NesttFurnitureHomePageRecommendedProductsSection({ designPreview }: { designPreview: boolean }) {
  const [products, catalog, attributes] = designPreview ? [[], null, null] : await Promise.all([
    loadPublicPopularPicks(), loadPublicProducts(), loadPublicAttributes(),
  ]);

  if (!designPreview && !products.length) {
    return (
      <div id="recommended" className="sectionarea py-8">
        <Link href="/products" className="text-sm font-semibold text-[#a93917] underline underline-offset-4">
          Browse all furniture
        </Link>
      </div>
    );
  }

  return (
    <section className="bg-white  py-4" id="recommended" aria-labelledby="recommended-title">
      <div className="sectionarea">
        <HomePageRecommendedCarousel title={designPreview ? "Recommended for You" : "Popular Picks"}
          eyebrow={designPreview ? "RECOMMENDED PICKS" : ""} controlsLabel={designPreview ? "recommended products" : "popular picks"}>
          {designPreview ? recommendedSlots.map((slot) => (
            <PopularPickCard key={slot.image} name={slot.name} slug={slot.slugs[0]}
              initialVariant={{ id: `preview-${slot.slugs[0]}`, name: slot.name, price: Number(slot.previewPrice.replace(/[^0-9]/g, "")), media: [{ url: slot.image }] }}
              colors={[]} hasAr={slot.previewAr} previewHref={`/products?category=${encodeURIComponent(slot.category)}`} />
          )) : products.map((product) => <HomePagePopularPickCard key={product.id} product={product} catalogProduct={catalog?.find((item) => item.id === product.id)} attributes={attributes ?? []} />)}
        </HomePageRecommendedCarousel>
      </div>
    </section>
  );
}
