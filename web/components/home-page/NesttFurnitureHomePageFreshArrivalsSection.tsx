import Link from "next/link";
import { defaultVariant } from "@/lib/catalog";
import { loadPublicAttributes, loadPublicProducts } from "@/lib/public-products";
import { HomePagePopularPickCard } from "./HomePagePopularPickCard";

export async function NesttFurnitureHomePageFreshArrivalsSection() {
  const [catalog, attributes] = await Promise.all([loadPublicProducts(), loadPublicAttributes()]);
  const products = catalog?.filter((product) => product.isNewArrival && defaultVariant(product)).slice(0, 4) ?? [];
  if (!products.length) return null;

  return <section id="fresh-arrivals" aria-labelledby="fresh-arrivals-title" className="bg-[#f8f7f6]  py-4"><div className="sectionarea"><div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold tracking-[1.1px] text-[#f15a22]">NEW IN STORE</p><h2 id="fresh-arrivals-title" className="storefront-section-title mt-1 font-semibold tracking-[-0.035em]">Fresh Arrivals</h2></div><Link href="/products?new=true" className="text-sm font-semibold text-[#a93917] underline underline-offset-4">View all releases</Link></div><div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{products.map((product) => <HomePagePopularPickCard key={product.id} product={product} catalogProduct={product} attributes={attributes ?? []} />)}</div></div></section>;
}
