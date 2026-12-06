import type { ProductDetail, ProductDetailVariant } from "@/lib/catalog";
import { PlusIcon } from "./ProductDetailsIcons";
import type { ProductInfoSection } from "./ProductInfoDrawer";
import { ProductOptions } from "./ProductOptions";

const infoTrigger = "flex min-h-12 w-full cursor-pointer items-center justify-between text-left text-base font-semibold hover:text-[#b2421b] lg:min-h-[57px] lg:text-lg";

export function ProductDetailsOptions({ product, variant, information, onInfo, onVariantChange }: {
  product: ProductDetail; variant?: ProductDetailVariant; information: ProductInfoSection[];
  onInfo: (section: ProductInfoSection) => void; onVariantChange: (id: string) => void;
}) {
  return (
      <div className="mt-5 lg:mt-[22px]">
        {variant && product.variants?.length && <ProductOptions variants={product.variants} selected={variant} onChange={onVariantChange} />}
        {information.map((section) => (
          <button key={section} type="button" aria-haspopup="dialog" onClick={() => onInfo(section)}
            className={`${infoTrigger} border-b border-[#e5e5ea]`}>
            {section}<PlusIcon className="size-5 text-[#505050]" />
          </button>
        ))}
      </div>
  );
}
