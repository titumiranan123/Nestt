import { SiteLoadingSignal } from "@/components/shared/SiteProgress";
import type { Metadata } from "next";
import { Suspense } from "react";
import { RoomPlanner } from "@/components/ar/RoomPlanner";
import { catalogArAssets } from "@/lib/ar-assets";
import { loadPublicArCatalog } from "@/lib/public-products";

export const metadata: Metadata = {
  title: "Design Your Room in 3D | Nestt",
  description: "Arrange furniture in a 3D room, adjust room dimensions, and share your design.",
};

export default function RoomPlannerPage() {
  return <Suspense fallback={<SiteLoadingSignal />}><RoomPlannerContent /></Suspense>;
}

async function RoomPlannerContent() {
  const rows = await loadPublicArCatalog();
  return <RoomPlanner catalog={catalogArAssets(rows)} />;
}
