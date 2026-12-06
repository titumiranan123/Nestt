import Image from "next/image";
import Link from "next/link";
import { HomePageArrowRightIcon } from "./nestt-furniture-home-page-icons";

export function FindShowroomSection() {
  return <section id="showrooms" aria-labelledby="find-showroom-title" className="bg-[#f8f7f6]   py-4"><div className="sectionarea grid overflow-hidden bg-white lg:grid-cols-2"><div className="relative min-h-[260px] sm:min-h-[360px]"><Image src="/assets/showrooms/interior.webp" alt="Furniture showroom interior" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" /></div><div className="flex flex-col items-start justify-center p-7 sm:p-8 lg:p-8"><p className="text-xs font-bold tracking-[0.1em] text-[#f15a22]">VISIT US</p><h2 id="find-showroom-title" className="mt-3 text-[30px] font-bold leading-tight tracking-[-0.035em] md:text-[40px]">Find a Showroom</h2><p className="mt-4 max-w-lg text-base leading-7 text-[#575757]">Explore furniture in person and find a showroom near you.</p><Link href="/showrooms" className="mt-7 inline-flex min-h-12 items-center gap-4 bg-[#f15a22] px-6 text-sm font-semibold text-white hover:bg-[#d74a15]">Find a Showroom <HomePageArrowRightIcon className="size-5" /></Link></div></div></section>;
}
