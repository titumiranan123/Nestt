import { money } from "@/lib/account/data";
import { defaultVariant, type CatalogProduct } from "@/lib/catalog";

type ProductSlot = {
  name: string;
  category: string;
  slugs: readonly string[];
  image: string;
  detail: string;
};

export const recommendedSlots = [
  {
    name: "Oslo High-Back Recliner", category: "chairs-ottomans",
    slugs: ["chairs-ottomans-oslo-high-back-recliner", "chairs-ottomans-oslo-high-back-lounge-chair"],
    image: "/assets/figma-home/product-oslo.png", detail: "White-Glove Included",
    tag: "Trending Lounge Chair", accent: true, bestsellerTagStyle: "rounded-accent", previewPrice: "৳ 48,500",
    previewRating: 4.9, previewReviews: 128, previewAr: true, previewSwatches: ["#3b2519", "#7d5a38"],
  },
  {
    name: "Kyoto Extendable Dining Table", category: "tables",
    slugs: ["tables-kyoto-extendable-dining-table"],
    image: "/assets/figma-home/product-kyoto.png", detail: "6 to 8 Person Transform",
    tag: "Solid Beech Joinery", accent: false, bestsellerTagStyle: "neutral", previewPrice: "৳ 62,000",
    previewRating: 5.0, previewReviews: 84, previewAr: true, previewSwatches: ["#7d5a38", "#b99a75"],
  },
  {
    name: "Sylvan Hydraulic King Bed", category: "beds-bedroom",
    slugs: ["beds-bedroom-sylvan-hydraulic-king-bed"],
    image: "/assets/figma-home/product-sylvan.png", detail: "Gas-Lift Piston Compartment",
    tag: "Bestseller Bedroom", accent: true, bestsellerTagStyle: "accent", previewPrice: "৳ 94,000",
    previewRating: 4.8, previewReviews: 310, previewAr: false, previewSwatches: ["#3b2519", "#1e130d"],
  },
  {
    name: "Arcus Fluted Timber Credenza", category: "storage-cabinets",
    slugs: ["storage-cabinets-arcus-fluted-timber-credenza"],
    image: "/assets/figma-home/product-arcus.png", detail: "Soft-Close German Rails",
    tag: "Architectural Storage", accent: false, bestsellerTagStyle: "neutral", previewPrice: "৳ 56,000",
    previewRating: 4.9, previewReviews: 92, previewAr: true, previewSwatches: ["#3b2519", "#b99a75"],
  },
] satisfies (ProductSlot & {
  tag: string;
  accent: boolean;
  bestsellerTagStyle: "neutral" | "accent" | "rounded-accent";
  previewPrice: string;
  previewRating: number;
  previewReviews: number;
  previewAr: boolean;
  previewSwatches: string[];
})[];

export const arrivalSlots = [
  {
    name: "Vanguard Modular Sectional", category: "sofas-sectionals",
    slugs: ["sofas-sectionals-vanguard-modular-sectional", "sofas-sectionals-alder-modular-sectional"],
    image: "/assets/figma-home/fresh-vanguard.png", detail: "Built-in side console & stain-resistant fabric weave",
    previewPrice: "৳ 1,18,000", previewPreviousPrice: "৳ 1,35,000", previewSavings: "SAVE 15%",
  },
  {
    name: "Aero Bentwood Occasional Chair", category: "chairs-ottomans",
    slugs: ["chairs-ottomans-aero-bentwood-occasional-chair", "chairs-ottomans-aero-bentwood-accent-chair"],
    image: "/assets/figma-home/fresh-aero.png", detail: "Steam-bent curved teak with textured bouclé cushioning",
    previewPrice: "৳ 32,500", previewPreviousPrice: "৳ 37,000", previewSavings: "SAVE 12%",
  },
  {
    name: "Krona Smart Study Desk", category: "tables",
    slugs: ["tables-krona-smart-study-desk", "tables-krona-cantilevered-study-desk"],
    image: "/assets/figma-home/fresh-krona.png", detail: "Integrated Qi wireless charging & velvet utility drawers",
    previewPrice: "৳ 41,000", previewPreviousPrice: "৳ 47,000", previewSavings: "SAVE 13%",
  },
] satisfies (ProductSlot & {
  previewPrice: string;
  previewPreviousPrice: string;
  previewSavings: string;
})[];

export function homePageProductDetails(product?: CatalogProduct) {
  const variant = defaultVariant(product ?? {});
  const price = variant?.price == null ? NaN : Number(variant.price);
  const formattedPrice = Number.isFinite(price) ? money(price).replace("৳", "৳ ") : "Price unavailable";
  const swatches = new Map<string, string>();
  for (const option of product?.variants?.flatMap((item) => item.variantOptions ?? []) ?? []) {
    if (option.swatch && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(option.swatch)) {
      swatches.set(option.swatch, option.displayValue ?? "Available finish");
    }
  }

  return {
    variant,
    price: product?.isPriceOnRequest ? "Price on request" : formattedPrice,
    detail: product?.features?.[0] ?? product?.category?.name,
    swatches: [...swatches].slice(0, 2),
  };
}

export function resolveHomePageProduct(slot: ProductSlot, products: CatalogProduct[] | null) {
  const product = products?.find((item) => item.name.toLowerCase() === slot.name.toLowerCase())
    ?? slot.slugs.map((slug) => products?.find((item) => item.slug === slug)).find(Boolean);
  const details = homePageProductDetails(product);

  return {
    ...details,
    product,
    name: product?.name ?? slot.name,
    href: product ? `/products/${encodeURIComponent(product.slug)}` : `/products?category=${encodeURIComponent(slot.category)}`,
    detail: details.detail ?? slot.detail,
  };
}
