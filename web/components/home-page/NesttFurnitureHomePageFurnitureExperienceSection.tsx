import Image from "next/image";
import Link from "next/link";
import { homePageExperienceCards } from "./nestt-furniture-home-page-content";
import { HomePageDesignIcon } from "./nestt-furniture-home-page-icons";

export function NesttFurnitureHomePageFurnitureExperienceSection() {
  return (
    <section className="bg-[#f5f5f5] px-5 py-6" id="inspiration">
      <div className="mx-auto max-w-[1400px]">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:h-[516px] lg:grid-cols-[1fr_1.035fr_1fr] lg:gap-0">
          <HomePageExperienceCard card={homePageExperienceCards[0]} />
          <div className="order-first flex flex-col items-center px-4 py-6 text-center sm:col-span-2 sm:py-8 lg:order-none lg:col-span-1 lg:h-full lg:px-8 lg:py-12">
            <div className="grid w-full max-w-[520px] gap-4 lg:max-w-none lg:pr-4">
              <h2 className="storefront-section-title font-semibold tracking-[-0.035em] text-[#2c292a]">Experience Furniture Like Never Before</h2>
              <p className="text-base leading-[1.5] text-[#575757] lg:text-[20px]">Explore every detail, visualize furniture in your space, and discover your perfect fit before you buy.</p>
            </div>
            <a className="mt-6 inline-flex h-[52px] items-center justify-center bg-[#f15a22] px-6 text-base font-semibold text-white transition-colors hover:bg-[#d74a15] active:bg-[#b64012] lg:mt-[35px]" href="#recommended">Shop Now</a>
          </div>
          <HomePageExperienceCard card={homePageExperienceCards[1]} />
        </div>
      </div>
    </section>
  );
}

function HomePageExperienceCard({ card }: { card: (typeof homePageExperienceCards)[number] }) {
  const isAr = card.action === "Try AR";
  return (
    <Link className="group relative flex h-full min-h-[340px] cursor-pointer flex-col justify-end overflow-hidden px-6 py-12 text-white max-[767px]:px-5 max-[767px]:py-8" href={card.href}>
      <Image className="object-cover transition-transform duration-700 group-hover:scale-[1.03] motion-reduce:transition-none" src={card.image} alt="" fill sizes="(max-width: 639px) 100vw, 50vw" />
      <div className="absolute inset-0 bg-black/[0.36] transition-colors group-hover:bg-black/45" />
      <div className="relative z-10 flex w-full flex-col items-start">
        <span className="inline-flex rounded-full bg-black/25 px-4 py-2 text-[14px] font-medium leading-5 text-white">{card.label}</span>
        <h3 className="storefront-section-title mt-4 font-semibold tracking-[-0.035em]">{card.title}</h3>
        <p className="mt-4 max-w-[409px] text-[20px] leading-[1.5] text-[#e0e0e0] max-[767px]:text-base">{card.description}</p>
        {isAr ? (
          <span className="mt-6 inline-flex h-[52px] items-center gap-2 border border-white/15 bg-black/[0.12] px-[23px] text-base font-medium"><span className="grid size-6 place-items-center"><HomePageDesignIcon name="ar-white" /></span>Try AR</span>
        ) : (
          <span className="mt-6 inline-flex items-center gap-px text-base font-medium leading-6"><span className="underline">Explore</span><span className="grid size-6 place-items-center"><HomePageDesignIcon name="chevron-white" /></span></span>
        )}
      </div>
    </Link>
  );
}
