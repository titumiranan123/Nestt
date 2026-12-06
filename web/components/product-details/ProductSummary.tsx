import Link from "next/link";
import { ChevronRight, Star } from "lucide-react";
import { ProductBadges } from "@/components/shared/ProductBadges";
import type { ProductDetail } from "@/lib/catalog";

export function ProductSummary({ product, description, designPreview }: {
  product: ProductDetail; description?: string | null; designPreview: boolean;
}) {
  const rating = Number(product.avgRating);
  return <>
      <nav aria-label="Breadcrumb" className="mb-2 flex flex-wrap items-center gap-1.5 text-sm leading-5 text-[#777]">
        <Link href="/" className="hover:underline">Home</Link><ChevronRight aria-hidden="true" className="size-3.5 shrink-0" />
        <Link href="/products" className="hover:underline">{designPreview ? "Living" : "Furniture"}</Link>
        {product.category && <><ChevronRight aria-hidden="true" className="size-3.5 shrink-0" />
          <Link href={`/products?category=${encodeURIComponent(product.category.slug)}`} className="hover:underline">{product.category.name}</Link>
        </>}
      </nav>
      <h1 className="text-[26px] font-medium leading-[1.2] tracking-[-0.02em] [overflow-wrap:anywhere] min-[360px]:text-[28px] lg:text-[36px] lg:leading-[43px]">{product.name}</h1>
      <ProductBadges product={product} className="mt-2" />
      {description && <p className="mt-1 line-clamp-2 text-base leading-6 text-[#555] lg:mt-0.5">{description}</p>}
      {rating > 0 && !!product.totalReviews && <div className="mt-1 flex items-center gap-1 text-sm leading-6">
        <Star aria-hidden="true" className="size-5 fill-[#f79900] text-[#f79900]" />
        <strong className="font-semibold">{rating.toFixed(1)}</strong>
        <span className="text-[#717171]">({product.totalReviews} reviews)</span>
      </div>}
  </>;
}
