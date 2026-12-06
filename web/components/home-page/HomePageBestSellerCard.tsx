import { NewProductCard } from "@/components/shared/NewProductCard";
import { money } from "@/lib/account/data";
import { catalogImageUrl, variantImage } from "@/lib/catalog";
import type { PublicPopularPick } from "@/lib/public-products";

export function HomePageBestSellerCard({ product }: { product: PublicPopularPick }) {
  const [variant] = product.variants;
  const image = variantImage(variant);
  const hasAr = variant.arAsset?.isPublished === true;
  return <NewProductCard title={product.name} href={variant.slug ? `/products/${encodeURIComponent(variant.slug)}` : `/products/${encodeURIComponent(product.slug)}?variant=${encodeURIComponent(variant.id)}`} image={catalogImageUrl(image?.url)} imageAlt={image?.alt ?? ""} hasAr={hasAr} has3d={hasAr} isNewArrival={product.isNewArrival} isBestSeller={product.isBestSeller} rating={Number(product.avgRating)} reviews={product.totalReviews ?? 0} price={money(Number(variant.price)).replace("৳", "৳ ")} detail={variant.name} finishes={[]} variantId={variant.id} />;
}
