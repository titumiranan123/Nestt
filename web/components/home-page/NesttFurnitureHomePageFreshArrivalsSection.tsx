import Image from "next/image";
import Link from "next/link";
import { ProductBadges } from "@/components/shared/ProductBadges";
import { loadPublicProducts } from "@/lib/public-products";
import { arrivalSlots, resolveHomePageProduct } from "./home-page-product-cards";
import { HomePageDesignIcon } from "./nestt-furniture-home-page-icons";

export async function NesttFurnitureHomePageFreshArrivalsSection({ designPreview }: { designPreview: boolean }) {
  const products = designPreview ? null : await loadPublicProducts();

  return (
    <section id="fresh-arrivals" aria-labelledby="fresh-arrivals-title">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="grid min-h-[68px] gap-[1.5px] pt-[5.5px]">
          <p className="text-xs font-bold leading-[16.5px] tracking-[1.1px] text-[#f15a22]">NEW IN STORE</p>
          <h2 id="fresh-arrivals-title" className="storefront-section-title font-semibold tracking-[-0.035em] text-[#2c292a]">Fresh Arrivals</h2>
        </div>
        <Link href="/products?new=true" className="inline-flex min-h-10 items-center gap-px text-base font-medium leading-6 text-[#575757] hover:text-[#b2421b] sm:min-h-0">
          <span className="underline">View All Releases</span><span className="grid size-6 place-items-center"><HomePageDesignIcon name="chevron-right" /></span>
        </Link>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {arrivalSlots.map((slot) => {
          const { product, variant, name, href, price, detail } = resolveHomePageProduct(slot, products);
          return (
            <Link key={slot.image} href={href} prefetch={false}
              className="group flex min-w-0 flex-col border border-[#e5e5ea] bg-white p-4 shadow-[0_1px_1px_rgba(0,0,0,0.05)] hover:border-[#b8ada5]">
              <div className="relative aspect-[422/202.86] overflow-hidden bg-[#f5f5f7]">
                <Image src={slot.image} alt="" fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
                {designPreview ? (
                  <span className="absolute left-2.5 top-2.5 bg-[#f15a22] px-2 py-0.5 text-[9px] font-bold leading-[13.5px] text-white">NEW ARRIVAL</span>
                ) : <ProductBadges product={product} className="absolute inset-x-2.5 top-2.5" />}
              </div>
              <h3 className="mt-3 text-sm font-bold leading-5 text-[#191919]">{designPreview ? slot.name : name}</h3>
              <p className="mt-1 min-h-4 text-xs leading-4 text-[#727272]">{designPreview ? slot.detail : detail}</p>
              <div className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 pt-3">
                <p className="text-base font-extrabold leading-6 text-[#191919]">{designPreview ? slot.previewPrice : price}</p>
                {designPreview && <s className="text-xs leading-4 text-[#727272]">{slot.previewPreviousPrice}</s>}
                {(designPreview || variant?.isOnSale) && <span className="ml-auto bg-[#fff1f1] px-1.5 py-0.5 text-[10px] font-bold leading-[15px] text-[#f15a22]">
                  {designPreview ? slot.previewSavings : "ON SALE"}
                </span>}
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
