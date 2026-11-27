import type { ProductBadgeFlags } from "@/lib/catalog";

const badgeClass = "rounded bg-[#fff1f1] px-2 py-0.5 text-[10px] font-semibold leading-[15px] text-[#a93917]";

export function ProductBadges({ product, className = "" }: { product?: ProductBadgeFlags; className?: string }) {
  if (!product?.isNewArrival && !product?.isBestSeller) return null;

  return (
    <div className={`flex flex-wrap items-center gap-1 ${className}`}>
      {product.isNewArrival && <span className={badgeClass}>New</span>}
      {product.isBestSeller && <span className={badgeClass}>Top Seller</span>}
    </div>
  );
}
