import Image from "next/image";
import Link from "next/link";
import { HomePageArrowRightIcon } from "./nestt-furniture-home-page-icons";

const categories = [
  ["King Beds", "king-beds", "beds-bedroom"], ["Wardrobes", "wardrobes", "storage-cabinets"],
  ["Dining Sets", "dining-sets", "tables"], ["Office Chairs", "office-chairs", "chairs-ottomans"],
  ["Sofas", "sofas", "sofas-sectionals"], ["Coffee Tables", "coffee-tables", "tables"],
  ["Storage", "storage", "storage-cabinets"], ["Dressing Tables", "dressing-tables", "tables"],
];
export function PopularFurnitureSection() {
  return <section aria-labelledby="popular-furniture-title" className="bg-[#f8f7f6]   py-4"><div className="sectionarea">
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 lg:mb-8"><div><h2 id="popular-furniture-title" className="text-[30px] font-bold leading-tight tracking-[-0.035em] md:text-[40px]">Shop Popular Furniture</h2><p className="mt-2 text-base text-[#575757] md:text-lg">Explore our most-loved furniture categories for every room in your home.</p></div><Link href="/products" className="inline-flex items-center gap-2 text-base font-medium text-[#f15a22] underline underline-offset-4">View all categories <HomePageArrowRightIcon className="size-5" /></Link></div>
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:gap-x-4 lg:gap-y-6">{categories.map(([label, image, category]) => <Link key={label} href={`/products?category=${category}`} className="group overflow-hidden rounded-[3px] border border-[#e3e1df] bg-white"><div className="relative aspect-[1.1] overflow-hidden bg-[#eee9e3]"><Image src={`/assets/home-sections/${image}.webp`} alt="" fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw" className="object-cover transition-transform duration-300 group-hover:scale-105" /></div><div className="flex min-h-14 items-center justify-between gap-2 px-4 py-3"><h3 className="text-base font-bold tracking-tight sm:text-lg">{label}</h3><HomePageArrowRightIcon className="size-5 shrink-0 text-[#f15a22]" /></div></Link>)}</div>
  </div></section>;
}
