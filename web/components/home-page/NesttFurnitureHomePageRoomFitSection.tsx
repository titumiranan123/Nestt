import Image from "next/image";
import Link from "next/link";
import { homePageFitSpaces } from "./nestt-furniture-home-page-content";
import { HomePageDesignIcon } from "./nestt-furniture-home-page-icons";

export function NesttFurnitureHomePageRoomFitSection() {
  return (
    <section id="more" aria-labelledby="room-fit-title" className="border-b border-[#e5e5ea] bg-[#f5f5f5]   py-4">
      <div className="sectionarea grid items-center gap-8 lg:grid-cols-12">
        <div className="grid justify-items-start gap-[18.8px] lg:col-span-5">
          <p className="inline-flex items-center gap-1.5 rounded-full border border-[#e5e5ea] bg-white px-[13px] py-1 font-[family-name:var(--font-nestt-montserrat)] text-[10px] font-bold leading-[15px] text-[#f15a22]">
            <HomePageDesignIcon name="room-advisor" /> NEST SPATIAL ROOM ADVISOR
          </p>
          <h2 id="room-fit-title" className="pt-[2.2px] text-[clamp(24px,2.5vw,36px)] font-bold leading-[1.15] tracking-[-0.035em] text-[#191919]">
            Not sure what fits your space?
          </h2>
          <p className="text-sm leading-[1.5] text-[#575757]">
            Explore furniture in your space with the Nestt room planner and find ideas for your home.
          </p>
          <div className="grid gap-[11.5px] pt-[9.2px]">
            <Link href="/room-planner" className="inline-flex h-[52px] w-fit items-center gap-2.5 bg-[#f15a22] px-6 text-base font-semibold text-white hover:bg-[#d74a15]">
              Explore Room Planner <span className="grid size-6 place-items-center"><HomePageDesignIcon name="chevron-white" /></span>
            </Link>
            <ul className="flex flex-wrap items-center gap-4 font-[family-name:var(--font-nestt-montserrat)] text-xs leading-4 text-[#727272]">
              <li className="flex items-center gap-1"><HomePageDesignIcon name="check-circle" />Explore room layouts</li>
              <li className="flex items-center gap-1"><HomePageDesignIcon name="check-circle" />Visualize furniture</li>
            </ul>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:gap-4 lg:col-span-7 lg:min-h-[333.09px]">
          {homePageFitSpaces.map((space) => (
            <Link className="group min-w-0 border border-[#e5e5ea] bg-white p-2 shadow-[0_1px_1px_rgba(0,0,0,0.05)] hover:border-[#b8ada5] sm:p-[12px]"
              href="#recommended" key={space.name}>
              <div className="relative aspect-[229.56/264.59] overflow-hidden rounded bg-[#f5f5f7]">
                <Image className={`absolute top-0 h-full max-w-none transition-transform duration-500 group-hover:scale-105 ${space.crop}`}
                  src={space.image} alt="" width={564} height={265} />
              </div>
              <h3 className="mt-2 font-[family-name:var(--font-nestt-montserrat)] text-xs font-bold leading-4 sm:mt-2.5">{space.name}</h3>
              <p className="font-[family-name:var(--font-nestt-inter)] text-[11px] leading-[16.5px] text-[#727272]">{space.description}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
