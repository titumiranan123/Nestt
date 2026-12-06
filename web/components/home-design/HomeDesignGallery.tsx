"use client";

import Link from "next/link";
import { BedDouble, BriefcaseBusiness, Pause, Play, Sofa, Utensils, PencilRuler } from "lucide-react";
import { useRef, useState } from "react";
import type { RoomDesign } from "@/lib/ar-room-design";
import { RoomPlanner } from "@/components/ar/RoomPlanner";
import type { ArAsset } from "@/lib/ar-assets";
export type PublishedRoom = { id: string; name: string; category: string; furnishingLevel: string; widthM: number; lengthM: number; heightM: number; interiorModelUrl: string | null; thumbnailUrl: string | null; items: { id: string; productVariantId: string; positionX: number; positionY: number; positionZ: number; rotationY: number }[] };

type Room = { design?: RoomDesign; name: string; width: number; length: number; wall: string; image?: string; category?: string; items?: string[]; level?: "Fully furnished" | "Semi-furnished" };
const emptyRooms: Room[] = [
  { name: "Neutral standard", width: 5, length: 4.6, wall: "#edeae5" }, { name: "Open spacious", width: 7, length: 6.3, wall: "#eeeae6" },
  { name: "Bright spacious", width: 5.2, length: 5, wall: "#f3f1ec" }, { name: "Cosy contemporary", width: 4.2, length: 4.3, wall: "#684b40" },
  { name: "Warm contemporary", width: 4, length: 4, wall: "#c8b8a1" }, { name: "Peaceful hideaway", width: 4.5, length: 3.4, wall: "#c5a297" },
  { name: "Refreshing oasis", width: 5, length: 4.2, wall: "#a6b8b9" }, { name: "Sunny natural", width: 5, length: 4.2, wall: "#ece9e2" },
];
const furnished: Room[] = [
  { name: "Contemporary living room", width: 5, length: 4.6, wall: "#d6ded5", category: "Living room", items: ["sofa", "coffee-table", "lounge-chair", "potted-plant"], level: "Fully furnished" },
  { name: "Calm bedroom", width: 5, length: 4.2, wall: "#e3e5dd", category: "Bedroom", items: ["demo-bed", "demo-drawer", "side-table"], level: "Fully furnished" },
];
const categories = [{ name: "All" }, { name: "Living room", icon: Sofa }, { name: "Bedroom", icon: BedDouble }, { name: "Office", icon: BriefcaseBusiness }, { name: "Dining", icon: Utensils }];
function roomDesign(room: Room): RoomDesign {
  if (room.design) return room.design;
  const positions: Record<string, [number, number]> = { "demo-bed": [0, -1], "demo-drawer": [-1.6, -1], "side-table": [1.5, -1], sofa: [0, -1], "coffee-table": [0, .8], "lounge-chair": [-1.5, .4], "demo-chair": [-1, .4], bookshelf: [1.5, -1], "potted-plant": [1.6, .7] };
  const design: RoomDesign = { width: room.width, length: room.length, wallColor: room.wall, sideWallColor: room.wall, carpetMode: "none", items: (room.items ?? []).map((slug, index) => ({ id: `preset-${index}`, slug, x: (positions[slug] ?? [0, 0])[0], y: 0, z: (positions[slug] ?? [0, 0])[1], rotation: 0 })) };
  return design;
}
function roomUrl(room: Room) {
  return `/home-design?design=${encodeURIComponent(JSON.stringify(roomDesign(room)))}`;
}
function EmptyPreview({ room }: { room: Room }) {
  return <svg viewBox="0 0 400 240" role="img" aria-label={`${room.name} empty room preview`} className="h-full w-full"><rect width="400" height="240" fill="#cecece"/><polygon points="55,48 190,26 190,139 55,165" fill={room.wall} stroke="#fafafa" strokeWidth="4"/><polygon points="190,26 344,47 344,165 190,139" fill={room.wall} stroke="#fafafa" strokeWidth="4"/><polygon points="55,165 190,139 344,165 208,221" fill="#b28a62" stroke="#fafafa" strokeWidth="4"/><path d="M77 166 211 211 M114 159 241 198 M153 152 272 186 M194 145 305 174" stroke="#987554" strokeWidth="2" opacity=".5"/><polygon points="91,70 132,64 132,112 91,119" fill="#dde6e9" stroke="white" strokeWidth="5"/><path d="M111 68v47" stroke="white" strokeWidth="3"/><polygon points="280,57 318,62 318,139 280,132" fill="#f1eee9" stroke="white" strokeWidth="3"/><circle cx="286" cy="102" r="2" fill="#aaa"/></svg>;
}
function Card({ room, catalog }: { room: Room; catalog: ArAsset[] }) {
  const [previewDesign] = useState(() => (room.items || room.design) ? roomDesign(room) : undefined);
  return <Link href={roomUrl(room)} className="group overflow-hidden rounded-[4px] bg-white shadow-[0_6px_20px_rgba(0,0,0,.12)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black"><div className="relative aspect-[1.6] overflow-hidden bg-[#cecece]">{previewDesign ? <div className="pointer-events-none absolute inset-0"><RoomPlanner catalog={catalog} previewDesign={previewDesign} /></div> : <EmptyPreview room={room}/>}<span className="absolute inset-x-0 bottom-0 bg-black/70 px-4 py-2 text-center text-sm font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">Design this room</span></div><div className="min-h-[75px] px-4 py-4"><h3 className="font-semibold text-[#484848]">{room.name}</h3><p className="mt-1 text-xs text-[#666]">{Number((room.width * room.length).toFixed(1))} m²</p></div></Link>;
}
export function HomeDesignGallery({ rooms, catalog }: { rooms: PublishedRoom[]; catalog: ArAsset[] }) {
  const labels: Record<string, string> = {LIVING_ROOM: "Living room", BEDROOM: "Bedroom", OFFICE: "Office", DINING: "Dining", OTHER: "Other"};
  const published: Room[] = rooms.filter(r => r && r.interiorModelUrl && Array.isArray(r.items)).map(r => ({ name:r.name, width:r.widthM, length:r.lengthM, wall:"#eeeeee", category:labels[r.category] ?? "Other", level:r.furnishingLevel === "SEMI_FURNISHED" ? "Semi-furnished" : "Fully furnished", design:{width:r.widthM,length:r.lengthM,height:r.heightM,interiorModelUrl:r.interiorModelUrl!,carpetMode:"none",items:r.items.map(i => ({id:i.id,productVariantId:i.productVariantId,x:i.positionX,y:i.positionY,z:i.positionZ,rotation:i.rotationY}))} }));
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(true);
  const [category, setCategory] = useState("All");
  const [level, setLevel] = useState<"Fully furnished" | "Semi-furnished">("Fully furnished");
  const publishedEmpty = published.filter(r => !r.design?.items.length);
  const visible = [...published.filter(r => r.design?.items.length), ...furnished].filter(room => (category === "All" || room.category === category) && room.level === level);
  function toggleVideo() { if (!video.current) return; if (video.current.paused) { void video.current.play().then(() => setPlaying(true)).catch(() => setPlaying(false)); } else { video.current.pause(); setPlaying(false); } }
  return <main className="bg-white text-[#111]"><div className="mx-auto max-w-[1600px] px-5 pb-24 pt-10 sm:px-10 lg:px-12 lg:pt-16">
    <section className="grid gap-8 lg:grid-cols-[.7fr_1.5fr] lg:gap-12"><div className="flex flex-col"><p className="flex items-center gap-3 text-2xl font-bold"><PencilRuler size={26}/> Nestt Home Design</p><div className="my-auto py-10 lg:py-16"><h1 className="max-w-[420px] text-4xl font-bold leading-[1.12] tracking-tight sm:text-5xl">Design your perfect space with Nestt</h1><p className="mt-6 max-w-[430px] text-lg leading-7 text-[#333]">Visualise, plan, and create the home of your dreams. See how furniture looks together in your space before you buy.</p></div></div><div className="relative aspect-video overflow-hidden bg-[#ddd] lg:aspect-auto lg:min-h-[500px]"><video ref={video} src="/assets/hero/living-room-video.mp4" autoPlay muted loop playsInline poster="/assets/hero/quality-living-room.webp" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} className="h-full w-full object-cover"/><button type="button" onClick={toggleVideo} aria-label={playing ? "Pause video" : "Play video"} className="absolute bottom-4 left-4 grid size-10 place-items-center rounded-full bg-black/70 text-white hover:bg-black">{playing ? <Pause size={18} fill="currentColor"/> : <Play size={18} fill="currentColor"/>}</button></div></section>
    <section className="pt-20" aria-labelledby="empty-heading"><h2 id="empty-heading" className="mb-8 text-3xl font-bold">Empty rooms</h2><div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">{[...publishedEmpty, ...emptyRooms].map(room => <Card key={room.name} room={room} catalog={catalog}/>)}</div></section>
    <section className="pt-20" aria-labelledby="furnished-heading"><h2 id="furnished-heading" className="mb-8 text-3xl font-bold">Furnished rooms</h2><div className="mb-8 flex flex-wrap items-center justify-between gap-5"><div className="flex flex-wrap gap-3" aria-label="Room category">{categories.map(({name, icon: Icon}) => <button key={name} type="button" onClick={() => setCategory(name)} aria-pressed={category === name} className={`flex min-h-10 items-center gap-2 rounded-full border px-5 text-sm font-semibold ${category === name ? "border-[#333] bg-white" : "border-transparent bg-[#f4f4f4] hover:bg-[#e8e8e8]"}`}>{Icon && <Icon size={19}/>} {name}</button>)}</div><div className="flex overflow-hidden rounded border border-[#aaa]">{(["Fully furnished", "Semi-furnished"] as const).map(option => <button type="button" key={option} aria-pressed={level === option} onClick={() => setLevel(option)} className={`px-4 py-2 text-xs font-bold ${level === option ? "bg-[#222] text-white" : "bg-white hover:bg-[#eee]"}`}>{option}</button>)}</div></div>{visible.length ? <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">{visible.map(room => <Card key={room.name} room={room} catalog={catalog}/>)}</div> : <p className="py-8 text-[#666]">No rooms in this category yet. Try another category.</p>}</section>
  </div></main>;
}
