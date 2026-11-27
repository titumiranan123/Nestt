import Image from "next/image";
import Link from "next/link";
import { priceOptions } from "@/components/products/products-listing-data";
import { HomePageChevronDownIcon } from "./nestt-furniture-home-page-icons";

const budgetImages: Record<string, string> = {
  "under-25000": "/assets/demo-catalog/nora-side-table/standard-hero.webp",
  "25000-50000": "/assets/demo-catalog/linden-lounge-chair/standard-hero.webp",
  "over-50000": "/assets/figma-home/fresh-vanguard.png",
};

export function NesttFurnitureHomePageBudgetSection() {
  return (
    <section id="shop-by-budget" aria-labelledby="budget-heading" className="bg-[#faf9f7] px-4 py-10 sm:px-6 md:py-14">
      <div className="mx-auto max-w-[1392px]">
        <h2 id="budget-heading" className="storefront-section-title text-center font-semibold tracking-[-0.035em] text-[#2c292a]">
          Shop by Budget
        </h2>
        <ul className="mt-6 grid gap-3 sm:grid-cols-3 md:mt-8 md:gap-4">
          {priceOptions.map(({ id, label }) => (
            <li key={id} className="min-w-0">
              <Link href={{ pathname: "/products", query: { price: id } }}
                className="group block h-full cursor-pointer border border-[#e5e5ea] bg-white p-2 transition-colors hover:border-[#f15a22] active:bg-[#fff5ef] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c84b1d]">
                <div className="relative aspect-[3/2] overflow-hidden bg-[#eee8de]">
                  <Image src={budgetImages[id]} alt="" fill
                    sizes="(min-width: 1440px) 436px, (min-width: 640px) 32vw, calc(100vw - 48px)"
                    className="object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.03]" />
                </div>
                <div className="flex min-h-12 items-center justify-between gap-2 px-2 pt-1 text-sm font-semibold sm:text-base lg:text-xl">
                  <span>{label}</span>
                  <HomePageChevronDownIcon className="size-5 shrink-0 -rotate-90 text-[#e55324] motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
