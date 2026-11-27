import Image from "next/image";
import Link from "next/link";
import { HomePageDesignIcon } from "./nestt-furniture-home-page-icons";

const showroomFeatures = [
  { icon: "floor-plan", label: "Floor Plan View" },
  { icon: "dimensions", label: "1:1 Dimensions" },
  { icon: "swatches", label: "Live Swatches" },
];

export function NesttFurnitureHomePageVirtualShowroomSection() {
  return (
    <section id="showrooms" aria-labelledby="showroom-title" className="px-5 py-12">
      <div className="relative isolate mx-auto max-w-[1400px] overflow-hidden border border-[#e5e5ea] bg-black text-white">
        <div className="absolute inset-[-14px_0_-4px_-31px] -z-20">
          <Image src="/assets/figma-home/showroom.png" alt="" fill sizes="100vw" className="object-cover opacity-50" />
        </div>
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#000,rgba(0,0,0,0.8)_50%,transparent)]" />
        <div className="flex max-w-[672px] flex-col items-start gap-9 p-6 sm:p-10 lg:p-16">
          <div className="grid gap-6">
            <div className="grid justify-items-start gap-4">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-[13px] py-[5px] font-[family-name:var(--font-nestt-montserrat)] text-[10px] font-bold leading-[15px] tracking-[1px] backdrop-blur-[6px]">
                <HomePageDesignIcon name="showroom" /> NEST 360° OMNIDIRECTIONAL SIMULATION
              </p>
              <h2 id="showroom-title" className="pt-px text-[34px] font-bold leading-[1.2] md:text-[48px]">
                Step Inside the Nestt<br className="hidden md:block" /> Virtual Showroom
              </h2>
            </div>
            <p className="text-sm leading-5 text-white/80">
              Walk freely through our multi-level architectural flagship pavilion without<br className="hidden xl:block" /> leaving your desk. Inspect scale, examine CNC robotic joints up close,<br className="hidden xl:block" /> and swap fabric finishes seamlessly in real time.
            </p>
          </div>
          <div className="grid w-full justify-items-start gap-4">
            <Link href="/room-planner" className="inline-flex h-[52px] items-center gap-2.5 bg-[#f15a22] px-6 text-base font-semibold leading-6 hover:bg-[#d74a15]">
              <span className="grid size-6 place-items-center"><HomePageDesignIcon name="showroom-3d" /></span> Enter Showroom
            </Link>
            <p className="flex items-center gap-2 font-[family-name:var(--font-nestt-montserrat)] text-xs leading-4 tracking-[0.6px] text-white/70">
              <HomePageDesignIcon name="headset" /> META QUEST &amp; WEB BROWSER COMPATIBLE
            </p>
          </div>
          <ul className="grid w-full gap-x-4 gap-y-3 border-t border-white/15 pt-[23px] font-[family-name:var(--font-nestt-montserrat)] text-xs font-semibold leading-4 text-white/90 sm:grid-cols-3">
            {showroomFeatures.map(({ icon, label }) => (
              <li className="flex items-center gap-2" key={icon}><HomePageDesignIcon name={icon} />{label}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
