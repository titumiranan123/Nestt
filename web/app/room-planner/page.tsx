import type { Metadata } from "next";
import { Suspense } from "react";
import { RoomPlanner } from "@/components/ar/RoomPlanner";
import { catalogArAssets } from "@/lib/ar-assets";
import { loadPublicArCatalog, loadPublicAttributes } from "@/lib/public-products";

export const metadata: Metadata = {
  title: "Design Your Room in 3D | Nestt",
  description: "Arrange furniture in a 3D room, adjust room dimensions, and share your design.",
};

export default function RoomPlannerPage() {
  return <Suspense fallback={<p className="py-20 text-center text-sm">Loading the room planner…</p>}><RoomPlannerContent /></Suspense>;
}

async function RoomPlannerContent() {
  const [rows, attributes] = await Promise.all([loadPublicArCatalog(), loadPublicAttributes()]);
  const roomOptions = attributes?.find(({ slug }) => slug === "room")?.options ?? [];
  return <RoomPlanner catalog={catalogArAssets(rows)} roomOptions={roomOptions}
    androidStoreUrl={process.env.ANDROID_STORE_URL} iosStoreUrl={process.env.IOS_STORE_URL} />;
}
