import Image from "next/image";
import Link from "next/link";
import { priceOptions } from "@/components/products/products-listing-data";
import { HomePageChevronDownIcon } from "./nestt-furniture-home-page-icons";

const budgetImages: Record<string, string> = {
  "under-25000": "/assets/home-sections/coffee-tables.webp",
  "25000-50000": "/assets/products/accent-chair.jpg",
  "50000-100000": "/assets/home-sections/sofas.webp",
  "over-100000": "/assets/home-sections/dining-sets.webp",
};

export function NesttFurnitureHomePageBudgetSection() {
  return (
    <section id="shop-by-budget" aria-labelledby="budget-heading" className="bg-[#faf9f7]   py-4">
      <div className="sectionarea">
        <h2 id="budget-heading" className="storefront-section-title text-center font-semibold tracking-[-0.035em] text-[#2c292a]">
          Shop by Budget
        </h2>
        <ul className="mt-6 grid grid-cols-2 gap-3 md:mt-8 md:grid-cols-4 md:gap-4">
          {priceOptions.map(({ id, label }) => (
            <li key={id} className="min-w-0">
              <Link href={{ pathname: "/products", query: { price: id } }}
                className="group relative block aspect-[4/3] h-full cursor-pointer overflow-hidden rounded-sm bg-[#eee8de] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c84b1d]">
                  <Image src={budgetImages[id]} alt="" fill
                    sizes="(min-width: 768px) 25vw, 50vw"
                    className="object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.03]" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3 text-sm font-semibold text-white sm:p-4 lg:text-lg">
                  <span>{label}</span>
                  <span className="grid size-10 shrink-0 place-items-center rounded-full border-2 border-[#f15a22] transition-colors group-hover:bg-[#f15a22]">
                    <HomePageChevronDownIcon className="size-5 -rotate-90" />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
