import Image from "next/image";
import { homePageRoomLinks } from "./nestt-furniture-home-page-content";
import { HomePageDesignIcon } from "./nestt-furniture-home-page-icons";

export function NesttFurnitureHomePageRoomShoppingSection() {
  return (
    <section className="bg-white  py-4" id="rooms">
      <div className="sectionarea">
        <div className="flex min-h-[60px] items-start justify-between gap-8 max-[767px]:flex-col">
          <h2 className="storefront-section-title font-semibold tracking-[-0.035em] text-[#2c292a]">Shop By Room</h2>
          <p className="max-w-[519px] text-right text-[20px] leading-[1.5] text-[#575757] max-[767px]:text-left max-[767px]:text-base md:mr-4">Discover furniture that brings comfort, style, and functionality to every corner of your home.</p>
        </div>
        <div className="mt-8 grid grid-cols-4 gap-3 max-[767px]:grid-cols-2">
          {homePageRoomLinks.map((room) => (
            <a className="group flex min-w-0 flex-col gap-4" href={room.href} key={room.name}>
              <div className="relative aspect-[413/551] w-full overflow-hidden bg-[#ede9e1] 2xl:aspect-[4/3]">
                <Image className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" src={room.image} alt={room.name} fill sizes="(max-width: 767px) 50vw, 25vw" />
              </div>
              <span className="inline-flex items-center gap-px text-base font-medium leading-6 text-[#575757]"><span className="underline">{room.name}</span><span className="grid size-6 place-items-center"><HomePageDesignIcon name="chevron-right" /></span></span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
