import { HomePageWishlistButton } from "@/components/home-page/HomePageWishlistButton";
import { recommendedSlots } from "@/components/home-page/home-page-product-cards";
import { StorefrontCardSampleHeart, StorefrontProductCard } from "@/components/shared/StorefrontProductCard";
import { money } from "@/lib/account/data";
import { catalogImageUrl, defaultVariant, variantImage, type ProductDetail } from "@/lib/catalog";
import { loadPublicArCatalog, loadPublicAttributes, loadPublicProducts } from "@/lib/public-products";
import { RecommendationProductCard } from "./RecommendationProductCard";
import { ProductSimilarCarousel } from "./ProductSimilarCarousel";

export async function ProductSimilarSection({ product, designPreview = false, recommendationTracking = false }: {
  product: ProductDetail; designPreview?: boolean; recommendationTracking?: boolean;
}) {
  const [catalog, arCatalog, attributes] = designPreview ? [null, null, null] : await Promise.all([
    loadPublicProducts(8_000), loadPublicArCatalog(), loadPublicAttributes(),
  ]);
  const arIds = new Set(arCatalog?.map(({ variantId }) => variantId));
  const colorOptions = new Map(attributes?.find((attribute) => ["color", "colour"].includes(attribute.slug))
    ?.options.map((option) => [option.id, option]));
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
          <StorefrontProductCard key={slot.image} title={slot.name} href={`/products?category=${slot.category}`} image={slot.image}
            cropDesignImage has3d hasAr={slot.previewAr} accent={slot.accent} tag={slot.tag}
            rating={slot.previewRating} reviews={slot.previewReviews} price={slot.previewPrice} detail={slot.detail}
            roundFinishes finishes={slot.previewSwatches.map((color) => [color, "Design finish"] as const)}>
            <StorefrontCardSampleHeart />
          </StorefrontProductCard>
        )) : related.map((item, index) => {
          const variant = defaultVariant(item);
          const image = catalogImageUrl(variantImage(variant)?.url);
          const hasAr = (item.variants ?? []).some((candidate) => arIds.has(candidate.id));
          const amount = Number(variant?.price);
          const finishes = new Map<string, string>();
          for (const option of (item.variants ?? []).flatMap((candidate) => candidate.variantOptions ?? [])) {
            const color = option.attributeOptionId ? colorOptions.get(option.attributeOptionId) : undefined;
            if (color?.value && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color.value)) finishes.set(color.value, color.name);
          }

          return (
            <RecommendationProductCard key={item.id} title={item.name} href={`/products/${encodeURIComponent(item.slug)}`}
              placement={recommendationTracking && variant ? {
                productId: product.id, variantId: variant.id, rank: index + 1, ruleVersion: "legacy-v1",
              } : undefined}
              image={image} imageAlt="" cropDesignImage={!!image && recommendedSlots.some((slot) => slot.image === image)}
              has3d={hasAr} hasAr={hasAr} isNewArrival={item.isNewArrival} isBestSeller={item.isBestSeller}
              rating={Number(item.avgRating)} reviews={item.totalReviews ?? 0} detail={item.features?.[0]}
              price={item.isPriceOnRequest ? "Price on request" : Number.isFinite(amount) ? money(amount).replace("৳", "৳ ") : "Price unavailable"}
              roundFinishes finishes={[...finishes].slice(0, 2)}>
              {variant && <div className="pointer-events-none absolute inset-x-2.5 top-2.5 z-10 sm:inset-x-[13px] sm:top-[13px] [&_button]:pointer-events-auto">
                <HomePageWishlistButton variantId={variant.id} productName={item.name} />
              </div>}
            </RecommendationProductCard>
          );
        })}
    </ProductSimilarCarousel>
  );
}
