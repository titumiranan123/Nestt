"use client";

import { useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { homePageFont } from "@/lib/fonts";
import { defaultVariant, type ProductDetail } from "@/lib/catalog";
import { NesttFurnitureHomePageFooter } from "@/components/home-page/NesttFurnitureHomePageFooter";
import { LiveProductSimilarSection } from "./LiveProductSimilarSection";
import { ProductGallery } from "./ProductGallery";
import { ProductPurchasePanel } from "./ProductPurchasePanel";
import { ProductInfoDrawer, type ProductInfoSection } from "./ProductInfoDrawer";

export function ProductDetailsPage({
  product, designPreview = false, similarProducts, recommendationsEnabled = false, recommendationTracking = false,
}: {
  product: ProductDetail;
  designPreview?: boolean;
  similarProducts?: ReactNode;
  recommendationsEnabled?: boolean;
  recommendationTracking?: boolean;
}) {
  const searchParams = useSearchParams();
  const variantId = searchParams.get("variant");
  const [activeInfo, setActiveInfo] = useState<ProductInfoSection | null>(null);
  const variant = product.variants?.find((item) => item.id === variantId) ?? defaultVariant(product);

  function selectVariant(id: string) {
    const url = new URL(window.location.href);
    url.searchParams.set("variant", id);
    window.history.replaceState(null, "", url);
  }

  const specs = new Map(
    (product.specification?.specs ?? []).map((item) => [item.label.toLowerCase(), item]),
  );
  for (const item of variant?.specification?.specs ?? []) {
    specs.set(item.label.toLowerCase(), item);
  }
  const specification = {
    specs: Array.from(specs.values()),
    image: variant?.specification?.image || product.specification?.image,
  };
  const description = variant?.description || product.description;
  const features = [...new Set([...(product.features ?? []), ...(variant?.features ?? [])])];
  const information: ProductInfoSection[] = [];
  if (description) information.push("Description");
  if (features.length) information.push("Features");
  if (specification.image || specs.size) information.push("Specifications");

  return (
    <div className={`${homePageFont.className} bg-white text-[#191919] [font-variation-settings:'opsz'_14]`}>
      <main>
        <div data-product-layout className={`mx-auto grid max-w-[1440px] items-start gap-6 px-4 pb-8 pt-4 md:grid-cols-[minmax(0,11fr)_minmax(0,9fr)] md:gap-7 lg:grid-cols-[minmax(0,219fr)_minmax(0,130fr)] lg:gap-3 lg:pb-4 ${designPreview ? "lg:min-h-[1126px]" : ""}`}>
          <ProductGallery
            key={variant?.id ?? product.id}
            variant={variant}
            fallbackMedia={defaultVariant(product)?.media}
            productName={product.name}
            onDimensions={information.includes("Specifications") ? () => setActiveInfo("Specifications") : undefined}
          />
          <ProductPurchasePanel
            designPreview={designPreview}
            product={product}
            variant={variant}
            onVariantChange={selectVariant}
            description={description}
            information={information}
            onInfo={setActiveInfo}
            recommendationTracking={recommendationTracking}
          />
        </div>
        {recommendationsEnabled ? (
          <LiveProductSimilarSection
            key={`${product.id}:${variant?.id ?? ""}`}
            productId={product.id}
            slug={product.slug}
            variantId={variant?.id}
            recommendationTracking={recommendationTracking}
          />
        ) : similarProducts}
      </main>
      <NesttFurnitureHomePageFooter />
      <ProductInfoDrawer
        activeInfo={activeInfo}
        description={description}
        features={features}
        specification={specification}
        onClose={() => setActiveInfo(null)}
      />
    </div>
  );
}
