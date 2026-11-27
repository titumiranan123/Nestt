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
              <p><strong className="text-[#33312c]">3D preview:</strong> drag or swipe to rotate; pinch or scroll to zoom.</p>
              <p><strong className="text-[#33312c]">Placement</strong> {asset.placement === "floor" ? "Choose “Place in your room” on a supported phone." : asset.placement === "wall" ? "Choose “Place on your wall” on a supported Android device." : "Rotate and zoom the ceiling model in 3D."}</p>
              {!asset.variantId && <p>This sample is available for layout previews.</p>}
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              {asset.placement === "floor" && <a href={`nestt://ar?asset=${encodeURIComponent(asset.slug)}`} className={`${action} bg-[#f15a22] text-white hover:bg-[#d74a15] active:bg-[#ba4317]`}>Open in Nestt app</a>}
              {asset.placement === "floor" && asset.variantId && <Link href={`/room-planner?variant=${encodeURIComponent(asset.variantId)}`} className={secondaryAction}>Open in room planner</Link>}
              {productPath && <Link href={productPath} className={secondaryAction}>View product</Link>}
              <Link href={fromProduct ? "/ar?from=product-details" : "/ar"} className={secondaryAction}>Explore other models</Link>
              {asset.sourceUrl && <a href={asset.sourceUrl} target="_blank" rel="noreferrer" className={secondaryAction}>View source</a>}
            </div>
            {asset.placement === "floor" && <div className="mt-5 border border-[#e9e5de] bg-[#faf9f6] p-4 text-sm leading-5 text-[#625e56] wrap-anywhere">
              <p className="font-semibold text-[#24231f]">Continue with this model after installing</p>
              <p className="mt-1">Install Nestt AR, return to this page, then tap Open in Nestt app. You can also scan the same QR again to open {asset.name} in camera AR.</p>
              <div className="mt-3 flex flex-wrap gap-4 font-semibold text-[#8a4b37]">
                {process.env.ANDROID_STORE_URL && <a href={process.env.ANDROID_STORE_URL} className="underline underline-offset-4">Install for Android</a>}
                {process.env.IOS_STORE_URL && <a href={process.env.IOS_STORE_URL} className="underline underline-offset-4">Install for iPhone</a>}
              </div>
              {!process.env.ANDROID_STORE_URL && !process.env.IOS_STORE_URL && <p className="mt-2 text-[#9d5b45]">App store links are not published yet.</p>}
            </div>}
            <ArPhoneQr path={asset.placement === "floor" ? `/ar/${encodeURIComponent(asset.slug)}` : `/ar?preview=${encodeURIComponent(asset.slug)}`} />
          </div>
        </section>
      </main>
    </div>
  );
}
