import Image from "next/image";
import Link from "next/link";
import { catalogImageUrl } from "@/lib/catalog";
import { fetchPublicCategories } from "@/lib/public-categories";
import { loadPublicProducts } from "@/lib/public-products";

type PublicCategory = { name: string; slug: string; isPopularCat: boolean; logo?: string | null };

const featuredCategories = [
  { label: "Sofas", slug: "sofas-sectionals", asset: "sofas", previewCount: 52 },
  { label: "Beds", slug: "beds-bedroom", asset: "beds", previewCount: 36 },
  { label: "Tables", slug: "tables", asset: "tables", previewCount: 44 },
  { label: "Chairs", slug: "chairs-ottomans", asset: "chairs", previewCount: 68 },
  { label: "Storage", slug: "storage-cabinets", asset: "storage", previewCount: 31 },
  { label: "Decor", slug: "rugs-decor", asset: "decor", previewCount: 82 },
];

async function loadPopularCategories(): Promise<PublicCategory[]> {
  try {
    const response = await fetchPublicCategories();
    const data: unknown = response?.ok ? await response.json() : null;
    return Array.isArray(data) ? data.filter((category: PublicCategory) => category.isPopularCat) : [];
  } catch {
    return [];
  }
}

export async function NesttFurnitureHomePageCategoryShoppingSection({ designPreview }: { designPreview: boolean }) {
  const [popular, products] = designPreview ? [[], null] : await Promise.all([loadPopularCategories(), loadPublicProducts()]);
  const counts = new Map<string, number>();
  for (const product of products ?? []) {
    const slug = product.category?.slug;
    if (slug) counts.set(slug, (counts.get(slug) ?? 0) + 1);
  }
  const additional = popular.filter((category) => !featuredCategories.some((item) => item.slug === category.slug));
  const cards = [
    ...featuredCategories.map(({ label, slug, asset, previewCount }) => ({ label, slug, image: `/assets/figma-home/category-${asset}.png`, local: true, count: designPreview ? previewCount : counts.get(slug) })),
    ...additional.map(({ name, slug, logo }) => ({ label: name, slug, image: catalogImageUrl(logo), local: false, count: counts.get(slug) })),
  ];

  return (
    <section className="bg-[#f5f5f5] px-5 pb-[64.5px] pt-16 sm:px-6" id="products" aria-labelledby="category-heading">
      <div className="mx-auto max-w-[1392px]">
        <div className="mx-auto mb-10 grid max-w-[600px] gap-[5.5px] pt-[5.5px] text-center">
          <p className="text-[12px] font-bold leading-[16.5px] tracking-[1.1px] text-[#f15a22]">BROWSE ARCHETYPES</p>
          <h2 id="category-heading" className="storefront-section-title font-semibold tracking-[-0.035em] text-[#2c292a]">Shop by Category</h2>
          <p className="pt-[2.5px] text-base leading-[1.5] text-[#575757] md:text-[20px]">Engineered precision, robotic joinery, and ergonomic craftsmanship for every living corner.</p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {cards.map(({ label, slug, image, local, count }) => (
            <Link key={slug} href={`/products?category=${encodeURIComponent(slug)}`}
              className="group flex min-h-[173px] flex-col items-center border border-[#e5e5ea] bg-white p-5 text-center shadow-[0_1px_1px_rgba(0,0,0,0.05)] hover:border-[#b8ada5]">
              <div className="size-20 shrink-0 overflow-hidden rounded-full bg-[#ece8df]">
                {image && (local
                  ? <Image src={image} width={80} height={80} alt="" className="size-full object-cover" />
                  : <img src={image} width={80} height={80} alt="" loading="lazy" className="size-full object-cover" />)}
              </div>
              <p className="mt-3 text-sm font-bold leading-5 text-[#191919]">{label}</p>
              <p className="mt-[2.5px] text-[11px] leading-[16.5px] text-[#727272] group-hover:underline">{count ? `${count} ${count === 1 ? "Model" : "Models"}` : "Browse collection"}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
