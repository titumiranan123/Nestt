import { HomePagePopularPickCard } from "@/components/home-page/HomePagePopularPickCard";
import { PopularPickCard } from "@/components/home-page/PopularPickCard";
import { recommendedSlots } from "@/components/home-page/home-page-product-cards";
import { defaultVariant, type ProductDetail } from "@/lib/catalog";
import { loadPublicAttributes, loadPublicProducts } from "@/lib/public-products";
import { RecommendationProductCard } from "./RecommendationProductCard";
import { ProductSimilarCarousel } from "./ProductSimilarCarousel";

export async function ProductSimilarSection({ product, designPreview = false, recommendationTracking = false }: {
  product: ProductDetail; designPreview?: boolean; recommendationTracking?: boolean;
}) {
  const [catalog, attributes] = designPreview ? [null, null] : await Promise.all([
    loadPublicProducts(8_000), loadPublicAttributes(),
  ]);
  const categoryId = product.category?.id;
  const candidates = (catalog ?? []).filter((item) => item.id !== product.id && item.slug !== product.slug);
  const related = [
    ...candidates.filter((item) => categoryId && item.category?.id === categoryId),
    ...candidates.filter((item) => !categoryId || item.category?.id !== categoryId),
  ].slice(0, 4);

  if (!designPreview && !related.length) return null;

  return (
    <ProductSimilarCarousel>
        {designPreview ? recommendedSlots.map((slot) => (
          <PopularPickCard key={slot.image} name={slot.name} slug={slot.slugs[0]}
            initialVariant={{ id: `preview-${slot.slugs[0]}`, name: slot.name, price: Number(slot.previewPrice.replace(/[^0-9]/g, "")), media: [{ url: slot.image }] }}
            colors={[]} hasAr={slot.previewAr} previewHref={`/products?category=${encodeURIComponent(slot.category)}`} />
        )) : related.map((item, index) => {
          const variant = defaultVariant(item);
          return <RecommendationProductCard key={item.id} placement={recommendationTracking && variant ? {
            productId: product.id, variantId: variant.id, rank: index + 1, ruleVersion: "legacy-v1",
          } : undefined}>
            <HomePagePopularPickCard product={item} catalogProduct={item} attributes={attributes ?? []} />
          </RecommendationProductCard>;
        })}
    </ProductSimilarCarousel>
  );
}
