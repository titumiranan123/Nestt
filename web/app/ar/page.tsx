import { Suspense } from "react";
import type { Metadata } from "next";
import { ArGalleryPage } from "@/components/ar/ArGalleryPage";
import { ArAssetPage } from "@/components/ar/ArAssetPage";
import { catalogArAssets, getArAsset } from "@/lib/ar-assets";
import { loadPublicArCatalog } from "@/lib/public-products";

export const metadata: Metadata = {
  title: "Try AR Room Models | Nestt",
  description: "Explore free sample furniture and decor models in 3D and augmented reality.",
};

type ArSearch = Promise<{ from?: string; preview?: string }>;

export default function ArPage({ searchParams }: { searchParams: ArSearch }) {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center bg-[#faf9f6] text-sm text-[#706c64]">Loading AR models…</div>}>
      <ArGalleryContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ArGalleryContent({ searchParams }: { searchParams: ArSearch }) {
  const { from, preview } = await searchParams;
  const sample = preview ? getArAsset(preview) : undefined;
  if (sample) return <ArAssetPage asset={sample} />;
  const assets = catalogArAssets(await loadPublicArCatalog());
  const asset = assets.find((entry) => entry.slug === preview);
  if (asset) return <ArAssetPage asset={asset} />;
  return <ArGalleryPage assets={assets} fromProduct={from === "product-details"} />;
}
