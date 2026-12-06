import { notFound } from "next/navigation";
import { getArAsset, catalogArAssets, getArAssetUrl } from "@/lib/ar-assets";
import { loadPublicArCatalog } from "@/lib/public-products";
import { FallbackCamera } from "@/components/ar/FallbackCamera";

export default async function FallbackPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const asset = getArAsset(slug) ?? catalogArAssets(await loadPublicArCatalog()).find((item) => item.slug === slug);
  if (!asset || asset.placement !== "floor") notFound();
  return <FallbackCamera name={asset.name} modelUrl={getArAssetUrl(asset)} />;
}
