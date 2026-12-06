"use client";

import type { ProductDetail, ProductDetailVariant } from "@/lib/catalog";
import type { ProductInfoSection } from "./ProductInfoDrawer";
import { ProductSummary } from "./ProductSummary";
import { ProductDetailsOptions } from "./ProductDetailsOptions";
import { ProductPurchaseActions } from "./ProductPurchaseActions";

export function ProductPurchasePanel({ product, variant, onVariantChange, description, information, onInfo, designPreview, recommendationTracking }: {
  product: ProductDetail;
  variant?: ProductDetailVariant;
  onVariantChange: (id: string) => void;
  description?: string | null;
  information: ProductInfoSection[];
  onInfo: (section: ProductInfoSection) => void;
  designPreview: boolean;
  recommendationTracking: boolean;
}) {
  return (
    <section aria-label="Product details" className="min-w-0 md:pt-3 lg:pl-[clamp(20px,2.78vw,40px)] lg:pt-6">
      <ProductSummary product={product} description={description} designPreview={designPreview} />
      <ProductDetailsOptions product={product} variant={variant} information={information} onInfo={onInfo} onVariantChange={onVariantChange} />
      <ProductPurchaseActions product={product} variant={variant} designPreview={designPreview} recommendationTracking={recommendationTracking} />
    </section>
  );
}
