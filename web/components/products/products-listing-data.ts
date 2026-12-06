import type { CatalogAttribute, CatalogProduct, ProductVariant } from "@/lib/catalog";
import { catalogImageUrl, variantImage } from "@/lib/catalog";

export type ListingCategory = {
  id: string;
  name: string;
  slug: string;
  logo?: string | null;
  parent?: { id: string; name: string; slug: string } | null;
};
export type FilterOption = { id: string; label: string };
export type FilterKey = "category" | "type" | "material" | "color" | "price" | "collection" | "finish";

export const roomTiles = [
  { slug: "sofas-sectionals", label: "Sofas & Sectionals", image: "/assets/figma-home/room-living.png" },
  { slug: "chairs-ottomans", label: "Chairs", image: "/assets/figma-home/room-dining.png" },
  { slug: "tables", label: "Tables", image: "/assets/figma-home/room-office.png" },
  { slug: "storage-cabinets", label: "Cabinets", image: "/assets/figma-home/room-bedroom.png" },
];

const categoryImages: Record<string, string> = {
  ...Object.fromEntries(roomTiles.map(({ slug, image }) => [slug, image])),
  "beds-bedroom": "/assets/figma-home/room-bedroom.png",
  lighting: "/assets/categories/lighting.jpg",
  "rugs-decor": "/assets/categories/decor.jpg",
};

export const filterLabels: Record<FilterKey, string> = {
  category: "Category", type: "Product Type", material: "Material", color: "Color",
  price: "Price", collection: "Collection", finish: "Finish",
};
export const filterKeys = Object.keys(filterLabels) as FilterKey[];

export const priceOptions: FilterOption[] = [
  { id: "under-25000", label: "Under ৳25,000" },
  { id: "25000-50000", label: "৳25,000–৳50,000" },
  { id: "50000-100000", label: "৳50,000–৳1,00,000" },
  { id: "over-100000", label: "Over ৳1,00,000" },
];

export const collectionOptions: FilterOption[] = [
  { id: "featured", label: "Featured" },
  { id: "new-arrivals", label: "New Arrivals" },
  { id: "bestsellers", label: "Bestsellers" },
];

export function displayCategoryName(category: ListingCategory) {
  return roomTiles.find((item) => item.slug === category.slug)?.label ?? category.name;
}

export function listingCategoryImage(category: ListingCategory) {
  return categoryImages[category.slug] ?? catalogImageUrl(category.logo) ?? "/assets/figma-home/room-living.png";
}

export function imageForProduct(product: CatalogProduct, variant?: ProductVariant) {
  return catalogImageUrl(variantImage(variant)?.url) ?? categoryImages[product.category?.slug ?? ""] ?? "/assets/figma-home/room-living.png";
}

export function inStock(product: CatalogProduct) {
  return (product.variants ?? []).some((variant) => variant.stockStatus !== "OUT_OF_STOCK" && (variant.stockQty === undefined || variant.stockQty > 0));
}

export function priceOf(product: CatalogProduct) {
  const prices = (product.variants ?? []).map((variant) => Number(variant.price)).filter(Number.isFinite);
  return prices.length ? Math.min(...prices) : undefined;
}

export function matchesPrice(product: CatalogProduct, id: string) {
  const price = priceOf(product);
  if (price === undefined || product.isPriceOnRequest) return false;
  if (id === "under-25000") return price < 25000;
  if (id === "25000-50000") return price >= 25000 && price <= 50000;
  if (id === "50000-100000") return price > 50000 && price <= 100000;
  if (id === "over-100000") return price > 100000;
  return id === "over-50000" && price > 50000;
}

export function matchesCollection(product: CatalogProduct, id: string) {
  if (id === "featured") return !!product.isFeatured;
  if (id === "new-arrivals") return !!product.isNewArrival;
  return id === "bestsellers" && !!product.isBestSeller;
}

export function specificationsFor(product: CatalogProduct, labels: readonly string[]) {
  return [
    ...(product.specification?.specs ?? []),
    ...(product.variants ?? []).flatMap((variant) => variant.specification?.specs ?? []),
  ].filter(({ label, value }) => value?.trim() && labels.includes(label.trim().toLowerCase())).map(({ value }) => value.trim());
}

export function attributeOptionsFor(product: CatalogProduct, attribute?: CatalogAttribute) {
  if (!attribute) return [];
  const ids = new Set((product.variants ?? []).flatMap((variant) =>
    (variant.variantOptions ?? []).filter((option) => option.attributeId === attribute.id).map((option) => option.attributeOptionId),
  ));
  return attribute.options.filter((option) => ids.has(option.id));
}
