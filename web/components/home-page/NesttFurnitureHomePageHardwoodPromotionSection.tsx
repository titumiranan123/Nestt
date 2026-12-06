import Image from "next/image";
import { HomePagePromotionDetails } from "./HomePagePromotionDetails";
import { HomePageDesignIcon } from "./nestt-furniture-home-page-icons";

export function NesttFurnitureHomePageHardwoodPromotionSection({ designPreview }: { designPreview: boolean }) {
  return (
    <section id="offers" aria-labelledby="hardwood-promotion-title"
      className="sectionarea grid items-center gap-8 overflow-hidden border border-[#e5e5ea] bg-[#1a1a1a] p-6 text-white sm:p-10 lg:grid-cols-12 lg:p-12">
      <div className="grid justify-items-start gap-4 lg:col-span-7">
        <p className="inline-flex items-center gap-2 rounded-full bg-[#f15a22] px-3 py-1 text-[11px] font-bold uppercase leading-[16.5px] tracking-[0.55px]">
          <HomePageDesignIcon name="offer" /> Nestt Festive Mega Savings
        </p>
        <h2 id="hardwood-promotion-title" className="pt-[1.75px] text-[34px] font-bold leading-[1.2] md:text-[48px]">
          Up to 25% Off Crafted<br className="hidden lg:block" /> Hardwood Essentials
        </h2>
        <p className="max-w-[576px] text-sm leading-5 text-white/80">
          Upgrade your home aesthetic with seasoned timber dining and living room collections.<br className="hidden xl:block" /> Enter promo code or visit any Nestt showroom across the country.
        </p>
        <HomePagePromotionDetails endAt={process.env.NESTT_PROMOTION_END} designPreview={designPreview} />
      </div>
      <div className="relative aspect-[448/336] w-full max-w-[448px] overflow-hidden border border-white/15 shadow-2xl lg:col-span-5 lg:justify-self-end">
        <Image src="/assets/figma-home/promo-image.png" alt="Timber dining furniture in a sunlit room" fill
          sizes="(min-width: 1024px) 448px, 90vw" className="object-cover" />
        <div className="absolute inset-0 bg-linear-to-t from-black/80 via-transparent to-transparent" />
        <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold leading-[16.5px]">
          <span>CERTIFIED BEECH SOLID WOOD</span>
          <span className="bg-[#f15a22] px-2 py-0.5">25% SAVINGS</span>
        </div>
      </div>
    </section>
  );
}
