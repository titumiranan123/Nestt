import { SiteLoadingSignal } from "@/components/shared/SiteProgress";
import { redirect } from "next/navigation";
import { ProductDetailsPage } from "@/components/product-details/ProductDetailsPage";
import { Suspense } from "react";
import { ProductSimilarSection } from "@/components/product-details/ProductSimilarSection";
import { productDetailsPreview } from "@/components/product-details/product-details-data";

export default function ProductDetailRoute() {
  if (process.env.NODE_ENV !== "development") redirect("/products");

  return (
    <Suspense fallback={<SiteLoadingSignal />}>
      <ProductDetailsPage product={productDetailsPreview} designPreview
        similarProducts={<ProductSimilarSection product={productDetailsPreview} designPreview />} />
    </Suspense>
  );
}
