import Image from "next/image";
import Link from "next/link";
import { recommendedSlots } from "./home-page-product-cards";
import { HomePageDesignIcon } from "./nestt-furniture-home-page-icons";

const bundles = [
  { name: "The Dine and Unwind Bundle", price: "৳ 48,500", badge: "Sale" },
  { name: "The Oslo Floor X Table Lamp Bundle", price: "৳ 56,000", badge: "Save ৳8,500" },
  { name: "The Sylvo Dining Chair X Plumas Extendable Dining Table Bundle", price: "৳ 48,500", badge: "Sale" },
  { name: "The Rosin Brunch Club Bundle", price: "৳ 48,500", badge: "Sale" },
];

export function NesttFurnitureHomePagePopularBundlesSection({ designPreview }: { designPreview: boolean }) {
  return (
    <section id="popular-bundles" aria-labelledby="popular-bundles-title" className="bg-white px-5 py-12 sm:px-6">
      <div className="mx-auto max-w-[1392px]">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 sm:mb-8">
          <div className="grid gap-1">
            <p className="flex items-center gap-1.5 text-[11px] font-bold leading-[17px] tracking-[1.1px] text-[#f15a22]">
              <HomePageDesignIcon name="sparkles" /> BUNDLES
            </p>
            <h2 id="popular-bundles-title" className="storefront-section-title font-semibold text-[#2c292a] [font-variation-settings:normal]">Popular Bundles</h2>
          </div>
          <Link href={designPreview ? "/products?preview=figma" : "/products"}
            className="inline-flex min-h-11 items-center gap-1 border border-[#e5e5ea] px-4 text-sm font-semibold text-[#191919] transition-colors hover:border-[#f15a22] hover:text-[#b2421b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f15a22] sm:h-[52px] sm:px-6 sm:text-base">
            Explore All Bundles <HomePageDesignIcon name="chevron-right" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {bundles.map(({ name, price, badge }) => (
            <article key={name} className="min-w-0 border border-[#e5e5ea] bg-white p-2.5 shadow-[0_1px_1px_rgba(0,0,0,0.05)] sm:p-[13px]">
              <div className="relative aspect-[4/5] overflow-hidden bg-[#f5f5f7]">
                <Image src={recommendedSlots[0].image} alt="" width={512} height={279}
                  className="absolute left-[-64.7%] top-0 h-full w-[229.39%] max-w-none" />
              </div>
              <h3 className="mt-3 text-sm font-bold leading-[21px] text-[#191919]">{name}</h3>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                <p className="text-base font-extrabold leading-6 text-[#191919]">{price}</p>
                <s className="text-xs leading-4 text-[#727272]">৳ 64,500</s>
                <span className="rounded bg-[#fff1e9] px-2 py-0.5 text-[10px] font-semibold leading-[15px] text-[#f15a22] lg:ml-auto">{badge}</span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
