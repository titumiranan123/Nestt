import { loadPublicAttributes, loadPublicPopularPicks, loadPublicProducts } from "@/lib/public-products";
import { recommendedSlots } from "./home-page-product-cards";
import { HomePagePopularPickCard } from "./HomePagePopularPickCard";
import { PopularPickCard } from "./PopularPickCard";
import { HomePageRecommendedCarousel } from "./HomePageRecommendedCarousel";

export async function NesttFurnitureHomePageBestSellingProductsSection({ designPreview }: { designPreview: boolean }) {
  const [picks, catalog, attributes] = designPreview ? [[], null, null] : await Promise.all([loadPublicPopularPicks(), loadPublicProducts(), loadPublicAttributes()]);
  const bestsellers = picks.filter(({ source }) => source === "sales");
  if (!designPreview && !bestsellers.length) return null;

  return <section id="best-selling-products" aria-labelledby="best-selling-title" className="bg-white py-12"><div className="sectionarea"><HomePageRecommendedCarousel title="Best Selling Products" headingId="best-selling-title" railId="best-selling-rail" eyebrow="BEST SELLERS" controlsLabel="best selling products" titleClassName="[font-variation-settings:normal]">
    {designPreview ? recommendedSlots.map((slot) => <PopularPickCard key={slot.name} name={slot.name} slug={slot.slugs[0]} initialVariant={{ id: `preview-${slot.slugs[0]}`, name: slot.name, price: Number(slot.previewPrice.replace(/[^0-9]/g, "")), media: [{ url: slot.image }] }} colors={[]} isBestSeller previewHref={`/products?category=${encodeURIComponent(slot.category)}`} />) : bestsellers.map((product) => <HomePagePopularPickCard key={product.id} product={product} catalogProduct={catalog?.find((item) => item.id === product.id)} attributes={attributes ?? []} />)}
  </HomePageRecommendedCarousel></div></section>;
}
