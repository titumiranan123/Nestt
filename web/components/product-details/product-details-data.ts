import type { ProductDetail, ProductDetailVariant } from "@/lib/catalog";

const detailsImage = "/assets/figma-home/pdp-sofa.png";

export const previewPrices = { current: 32500, previous: 37000, savings: "SAVE 12%" };

const sizes = ["1 Seater", "2 Seater", "101″ Two-Cushion Sofa", "L-Shape", "Corner", "Ottoman"];
const fabrics = [
  { name: "Natural Oat", color: "#e9e2cf" },
  { name: "Golden Wheat", color: "#d7b95b" },
  { name: "Burnt Clay", color: "#c95738" },
  { name: "Cedar Rust", color: "#9d4d32" },
  { name: "Tatum Slate (Boucle)", color: "#655747" },
  { name: "Forest Moss", color: "#314738" },
];

const previewVariants: ProductDetailVariant[] = sizes.flatMap((size, sizeIndex) => fabrics.map((fabric, fabricIndex) => ({
  id: `figma-sofa-${sizeIndex}-${fabricIndex}`,
  name: `${size} · ${fabric.name}`,
  price: previewPrices.current,
  isDefault: sizeIndex === 2 && fabricIndex === 4,
  stockQty: 10,
  stockStatus: "IN_STOCK",
  media: [{ url: detailsImage, isPrimary: true, alt: "Green upholstered sofa in a sunlit room" }],
  variantOptions: [
    { attributeId: "size", attributeOptionId: String(sizeIndex), attributeName: "Size", displayValue: size },
    { attributeId: "fabric", attributeOptionId: String(fabricIndex), attributeName: "Fabric", displayValue: fabric.name, swatch: fabric.color },
  ],
})));

const collectionItems = [
  { id: "preview-chair", image: "/assets/figma-home/pdp-collection-chair.png", price: 56000, reviews: 92 },
  { id: "preview-table", image: "/assets/figma-home/pdp-collection-table.png", price: 18000, reviews: 35 },
];

export const productDetailsPreview: ProductDetail = {
  id: "figma-sofa",
  slug: "aero-bentwood-premium-exclusive-sofa",
  name: "Aero Bentwood Premium Exclusive Sofa",
  description: "Steam-bent curved teak with textured bouclé cushioning",
  category: { id: "preview-sofa-category", name: "Sofa", slug: "sofas-sectionals" },
  avgRating: 4.9,
  totalReviews: 92,
  features: ["Steam-bent solid teak frame", "Textured bouclé cushioning"],
  specification: { specs: [{ id: "preview-width", label: "Width", value: "101 in" }] },
  variants: previewVariants,
  pairSources: collectionItems.map((item) => ({
    heading: "Other Items of This Collection",
    pairedProduct: {
      id: item.id,
      slug: item.id,
      name: "Arcus Fluted Timber Credenza",
      avgRating: 4.9,
      totalReviews: item.reviews,
      variants: [{
        id: `${item.id}-variant`, name: "Standard", price: item.price, isDefault: true,
        stockQty: 10, stockStatus: "IN_STOCK", media: [{ url: item.image, isPrimary: true }],
      }],
    },
  })),
};
