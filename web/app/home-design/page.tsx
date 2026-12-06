import { SiteLoadingSignal } from "@/components/shared/SiteProgress";
import type { Metadata } from "next";

import { Suspense } from "react";

import { RoomPlanner } from "@/components/ar/RoomPlanner";

import { catalogArAssets } from "@/lib/ar-assets";

import { loadPublicArCatalog } from "@/lib/public-products";

import { renderClientHeaders } from "@/lib/backend-context";

import { HomeDesignGallery, type PublishedRoom } from "@/components/home-design/HomeDesignGallery";



export const metadata: Metadata = { title: "Home Design | Nestt", description: "Choose a room and design it with Nestt furniture." };

export default function HomeDesignPage({ searchParams }: { searchParams: Promise<{ design?: string }> }) {

  return <Suspense fallback={<SiteLoadingSignal />}><HomeDesignContent searchParams={searchParams} /></Suspense>;

}

async function HomeDesignContent({ searchParams }: { searchParams: Promise<{ design?: string }> }) {

  const { design } = await searchParams;

  if (design !== undefined) return <Suspense fallback={<SiteLoadingSignal />}><RoomEditor /></Suspense>;

  const backend = process.env.BACKEND_API_URL?.replace(/\/+$/, "");

  let rooms: PublishedRoom[] = [];

  if (backend) try {

    const response = await fetch(`${backend}/public/room-scenes`, { cache: "no-store", headers: await renderClientHeaders(), signal: AbortSignal.timeout(4000) });

    if (response.ok) { const data: unknown = await response.json(); if (Array.isArray(data)) rooms = data as PublishedRoom[]; }

  } catch { /* Keep starter rooms available. */ }

  return <HomeDesignGallery rooms={rooms} catalog={catalogArAssets(await loadPublicArCatalog())} />;

}

async function RoomEditor() { return <RoomPlanner returnHref="/home-design" catalog={catalogArAssets(await loadPublicArCatalog())} />; }

