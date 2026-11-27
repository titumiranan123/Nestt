import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ProductDetailsPage } from "@/components/product-details/ProductDetailsPage";
import { ProductSimilarSection } from "@/components/product-details/ProductSimilarSection";
import { productDetailsPreview } from "@/components/product-details/product-details-data";

export default function ProductDetailRoute() {
  if (process.env.NODE_ENV !== "development") redirect("/products");

  return (
    <Suspense fallback={<p className="py-20 text-center text-sm">Loading product…</p>}>
      <ProductDetailsPage product={productDetailsPreview} designPreview
        similarProducts={<ProductSimilarSection product={productDetailsPreview} designPreview />} />
    </Suspense>
  );
}
