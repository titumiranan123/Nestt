import { PopularPickCard } from "./PopularPickCard";
import { defaultVariant, type CatalogAttribute, type CatalogProduct, type ProductVariant } from "@/lib/catalog";
import type { PublicPopularPick } from "@/lib/public-products";

export function HomePagePopularPickCard({ product, catalogProduct, attributes = [] }: { product: CatalogProduct | PublicPopularPick; catalogProduct?: CatalogProduct; attributes?: CatalogAttribute[] }) {
  const initialVariant = defaultVariant(product);
  if (!initialVariant) return null;
  const colorAttributes = attributes.filter(({ slug }) => ["color", "colour"].includes(slug.toLowerCase()));
  const variants = catalogProduct?.variants ?? [initialVariant];
  const colors = new Map<string, { id: string; label: string; swatch: string; variant: ProductVariant }>();
  for (const variant of variants) {
    for (const option of variant.variantOptions ?? []) {
      const attribute = colorAttributes.find((item) => item.id === option.attributeId);
      if (!attribute) continue;
      const preset = attribute.options.find((item) => item.id === option.attributeOptionId);
      const swatch = option.swatch ?? preset?.value;
      const label = option.displayValue || preset?.name;
      if (!label || !swatch || !/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(swatch)) continue;
      const id = option.attributeOptionId ?? `${attribute.id}:${swatch}`;
      const previous = colors.get(id);
      if (!previous || variant.id === initialVariant.id) colors.set(id, { id, label, swatch, variant: variant.id === initialVariant.id ? initialVariant : variant });
    }
  }
  const arAsset = "arAsset" in initialVariant ? initialVariant.arAsset as { isPublished?: boolean } | null : null;
  return <PopularPickCard name={product.name} slug={product.slug} initialVariant={initialVariant} colors={[...colors.values()]} isNewArrival={product.isNewArrival} isBestSeller={product.isBestSeller} isPriceOnRequest={product.isPriceOnRequest} hasAr={arAsset?.isPublished === true} />;
}
