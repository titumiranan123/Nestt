import Image from "next/image";
import Link from "next/link";
import { HomePageArrowRightIcon } from "./nestt-furniture-home-page-icons";

const cards = [["Desks", "/assets/demo-catalog/form-office-desk/standard-hero.webp", "tables"], ["Office Chairs", "/assets/home-sections/office-chairs.webp", "chairs-ottomans"], ["Storage", "/assets/demo-catalog/harbor-drawer-cabinet/standard-hero.webp", "storage-cabinets"], ["Meeting Tables", "/assets/demo-catalog/ellis-round-dining-table/standard-hero.webp", "tables"]];

export function OfficeCollectionSection() {
  return (
    <section aria-labelledby="office-title" className="bg-[#f3f3f3] py-4">
      <div className="sectionarea grid gap-6 lg:grid-cols-2 lg:items-stretch lg:gap-8">
        <div className="relative min-h-[340px] overflow-hidden sm:min-h-[480px] lg:min-h-[680px]">
          <Image src="/assets/home-sections/office.webp" alt="A contemporary office furnished with desks and chairs" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
          <span aria-hidden="true" className="absolute bottom-0 left-0 h-1 w-12 bg-[#f15a22]" />
        </div>
        <div className="flex flex-col justify-center py-3 lg:py-6">
          <span aria-hidden="true" className="block h-1 w-10 rounded-full bg-[#f15a22]" />
          <h2 id="office-title" className="mt-5 text-[30px] font-normal leading-[1.12] tracking-[-0.035em] text-[#191919] md:text-[40px]">Furniture for<br />Better Workspaces</h2>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#666] sm:text-base">Explore furniture for offices and shared spaces.</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link href="/products?category=chairs-ottomans" className="inline-flex min-h-12 items-center justify-center gap-4 rounded-md bg-[#f15a22] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#d74a15]">Explore Office Furniture <HomePageArrowRightIcon className="size-5" /></Link>
            <Link href="/products" className="inline-flex min-h-12 items-center justify-center gap-4 rounded-md border border-[#f15a22] px-5 text-sm font-semibold text-[#f15a22] transition-colors hover:bg-[#fff5ef]">Explore Commercial <HomePageArrowRightIcon className="size-5" /></Link>
          </div>
          <div className="mt-8">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
              {cards.map(([label, image, category]) => (
                <Link key={label} href={`/products?category=${category}`} className="group relative aspect-[4/5] min-w-0 overflow-hidden rounded-xl bg-[#ebe7e2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f15a22]">
                  <Image src={image} alt="" fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 13vw" className="object-cover transition-transform duration-300 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-1 p-3"><span className="text-xs font-semibold leading-tight text-white sm:text-sm">{label}</span><HomePageArrowRightIcon className="size-4 shrink-0 text-[#f15a22] transition-transform group-hover:translate-x-1" /></div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
