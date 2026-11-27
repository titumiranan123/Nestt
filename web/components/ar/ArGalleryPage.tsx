import Link from "next/link";
import { ArIcon } from "@/components/shared/ArIcon";
import { arAssets, type ArAsset } from "@/lib/ar-assets";
import { homePageFont } from "@/lib/fonts";

const cardColors = ["bg-[#e6ded1]", "bg-[#d7ded6]", "bg-[#dedbd4]", "bg-[#e6ded8]", "bg-[#d7d6d0]"];

export function ArGalleryPage({ assets = [], fromProduct = false }: { assets?: ArAsset[]; fromProduct?: boolean }) {
  return (
    <div className={`${homePageFont.className} min-h-screen bg-[#faf9f6] text-[#24231f] [font-variation-settings:'opsz'_14]`}>
      <main className="mx-auto max-w-[1280px] px-4 pb-12 pt-6 sm:px-8 sm:pb-20 sm:pt-10 lg:px-12">
        <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap items-center gap-2 text-xs text-[#77736c]">
          <Link href="/" className="hover:text-[#f15a22]">Home</Link>
          {fromProduct && <><span aria-hidden="true">/</span><Link href="/product-details" className="hover:text-[#f15a22]">Oslo recliner</Link></>}
          <span aria-hidden="true">/</span><span className="text-[#25231f]">AR room models</span>
        </nav>

        {fromProduct && <Link href="/product-details" className="mb-7 inline-flex min-h-11 items-center text-sm font-medium text-[#625e56] underline underline-offset-4 hover:text-[#f15a22]">← Back to Oslo product</Link>}

        <section className="max-w-3xl">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#a2513d]"><ArIcon className="size-5" /> Nestt room preview</p>
          <h1 className="storefront-section-title mt-4 font-semibold">See room models in your space.</h1>
          <p className="mt-4 max-w-2xl text-base leading-6 text-[#706c64]">Rotate a model in 3D or place it on the supported surface with a compatible phone.</p>
        </section>

        <Link href="/room-planner" className="mt-7 inline-flex min-h-12 items-center justify-center bg-[#f15a22] px-5 text-center text-sm font-semibold text-white transition-colors hover:bg-[#d74a15] active:bg-[#ba4317] max-sm:w-full">Open room designer ↗</Link>

        {!!assets.length && <AssetCollection title="Product models" assets={assets} />}
        <AssetCollection title="Sample models" assets={arAssets} fromProduct={fromProduct} />
      </main>
    </div>
  );
}

function AssetCollection({ title, assets, fromProduct }: { title: string; assets: ArAsset[]; fromProduct?: boolean }) {
  return (
        <section aria-label={title} className="mt-12">
          <div className="mb-5 flex items-end justify-between gap-4">
            <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {assets.map((asset, index) => (
              <article key={asset.slug} className="group overflow-hidden border border-[#e9e5de] bg-white transition-colors hover:border-[#cd9b86]">
                <Link href={`/ar/${asset.slug}${fromProduct ? "?from=product-details" : ""}`} className="block focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#f15a22]">
                  <div className={`relative grid aspect-[1.25] place-items-center ${cardColors[index % cardColors.length]}`}>
                    {asset.image && <img src={asset.image} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />}
                    <span className="absolute left-4 top-4 bg-white/90 px-2.5 py-1.5 text-xs font-semibold text-[#5a554d]">{asset.placement === "floor" ? "Floor AR" : asset.placement === "wall" ? "Wall AR" : "3D preview"}</span>
                    <span className="absolute bottom-4 right-4 grid size-10 place-items-center rounded-full bg-white text-[#34312b] shadow-sm transition-transform group-hover:translate-x-1"><ArIcon className="size-5" /></span>
                  </div>
                  <div className="p-4">
                    <p className="text-xs font-semibold text-[#a2513d]">{asset.category}</p>
                    <h3 className="mt-1 text-base font-semibold wrap-anywhere">{asset.name}</h3>
                    <p className="mt-2 text-sm text-[#77736c] group-hover:text-[#a2513d]">3D-তে দেখুন <span aria-hidden="true">→</span></p>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        </section>
  );
}
