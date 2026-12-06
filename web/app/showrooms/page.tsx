import { SiteLoadingSignal } from "@/components/shared/SiteProgress";
import type { Metadata } from "next";
import { Suspense } from "react";
import { ShowroomFinder } from "@/components/showrooms/ShowroomFinder";
import { sampleShowrooms, type Showroom } from "@/components/showrooms/showroom-data";
import { renderClientHeaders } from "@/lib/backend-context";
import "@/components/showrooms/showrooms.css";

export const metadata: Metadata = {
  title: "Find a showroom | Nestt",
  description: "Explore Nestt showroom locations by district and plan your furniture showroom visit.",
};

export default function ShowroomsPage() {
  return <Suspense fallback={<SiteLoadingSignal />}><StoreDirectory /></Suspense>;
}

type PublicStore = {
  id: string;
  title: string;
  district: { name: string };
  location: string;
  number: string | null;
  openCloseRange: string | null;
  mapUrl: string;
  mapEmbedUrl: string | null;
  latitude: number | null;
  longitude: number | null;
};

async function loadStores(): Promise<Showroom[] | null> {
  const backend = process.env.BACKEND_API_URL?.replace(/\/+$/, "");
  if (!backend) return null;
  try {
    const response = await fetch(`${backend}/public/store-locations`, { cache: "no-store", headers: await renderClientHeaders(), signal: AbortSignal.timeout(4000) });
    if (!response.ok) return null;
    const stores: PublicStore[] = await response.json();
    return stores.map((store, index) => ({
      id: store.id,
      displayNumber: index + 1,
      name: store.title,
      district: store.district.name,
      area: store.location,
      phone: store.number,
      hours: store.openCloseRange,
      mapUrl: store.mapUrl,
      mapEmbedUrl: store.mapEmbedUrl,
      coordinates: store.latitude === null || store.longitude === null ? undefined : { latitude: store.latitude, longitude: store.longitude },
    }));
  } catch {
    return null;
  }
}

async function StoreDirectory() {
  const stores = await loadStores();
  return <ShowroomFinder showrooms={stores ?? sampleShowrooms} sample={stores === null} />;
}
