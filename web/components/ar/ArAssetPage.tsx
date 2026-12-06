import Link from "next/link";
import { ArModelViewer } from "@/components/ar/ArModelViewer";
import { ArPhoneQr } from "@/components/ar/ArPhoneQr";
import type { ArAsset } from "@/lib/ar-assets";
import { homePageFont } from "@/lib/fonts";

const action = "inline-flex min-h-12 max-w-full items-center justify-center px-5 text-center text-sm font-semibold transition-colors max-sm:w-full";
const secondaryAction = `${action} border border-[#302d27] hover:bg-[#f8f6f2] active:bg-[#eee9df]`;

export function ArAssetPage({ asset, fromProduct = false }: { asset: ArAsset; fromProduct?: boolean }) {
  const productPath = asset.productSlug && asset.variantId ? `/products/${encodeURIComponent(asset.productSlug)}?variant=${encodeURIComponent(asset.variantId)}` : undefined;
  const label = asset.variantId ? "Product model" : "Sample model";
  return (
    <div className={`${homePageFont.className} min-h-screen bg-white text-[#24231f] [font-variation-settings:'opsz'_14]`}>
      <main className="mx-auto max-w-[1280px] px-4 pb-12 pt-6 sm:px-8 sm:pb-16 sm:pt-8 lg:px-12">
        <nav aria-label="Breadcrumb" className="mb-7 flex flex-wrap items-center gap-2 text-xs text-[#77736c]">
          <Link href="/" className="hover:text-[#f15a22]">Home</Link><span aria-hidden="true">/</span>
          {productPath && <><Link href={productPath} className="hover:text-[#f15a22]">Product details</Link><span aria-hidden="true">/</span></>}
          {!productPath && fromProduct && <><Link href="/product-details" className="hover:text-[#f15a22]">Oslo recliner</Link><span aria-hidden="true">/</span></>}
          <Link href={fromProduct ? "/ar?from=product-details" : "/ar"} className="hover:text-[#f15a22]">AR room models</Link><span aria-hidden="true">/</span>
          <span className="min-w-0 text-[#25231f] wrap-anywhere" aria-current="page">{asset.name}</span>
        </nav>

        <section className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(320px,0.7fr)] lg:gap-12">
          <div className="min-w-0 overflow-hidden border border-[#e9e5de]">
            <ArModelViewer asset={asset} />
          </div>
          <div className="flex min-w-0 flex-col justify-center py-2 lg:py-8">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#a2513d]">{asset.category} · {label}</p>
            <h1 className="storefront-section-title mt-3 font-semibold wrap-anywhere">{asset.name}</h1>
            <p className="mt-4 text-base leading-6 text-[#706c64] wrap-anywhere">{asset.description}</p>
            <p className="mt-3 text-sm text-[#706c64]">Model X × Y × Z: {asset.dimensionsMm.join(" × ")} mm</p>
            <div className="mt-7 space-y-3 border-y border-[#e9e6e0] py-5 text-sm leading-5 text-[#625e56]">
              <p><strong className="text-[#33312c]">Camera AR:</strong> {asset.placement === "ceiling" ? "Ceiling placement is not supported." : "On a supported phone, tap “Place in your room” to view this item through your camera."}</p>
              {!asset.variantId && <p>This sample is available for layout previews.</p>}
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              {productPath && <Link href={productPath} className={secondaryAction}>View product</Link>}
              <Link href={fromProduct ? "/ar?from=product-details" : "/ar"} className={secondaryAction}>Explore other models</Link>
              {asset.sourceUrl && <a href={asset.sourceUrl} target="_blank" rel="noreferrer" className={secondaryAction}>View source</a>}
            </div>
            <ArPhoneQr path={asset.placement === "floor" ? `/ar/${encodeURIComponent(asset.slug)}` : `/ar?preview=${encodeURIComponent(asset.slug)}`} />
          </div>
        </section>
      </main>
    </div>
  );
}
