"use client";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { catalogImageUrl } from "@/lib/catalog";

type Hotspot = { id: string; x: number; y: number; name: string; variant: string; price: number; isPriceOnRequest: boolean; slug: string; image: string | null };
export type LookSectionData = { title: string; description: string | null; looks: { id: string; title: string; imageUrl: string; imageAlt: string; imageWidth: number; imageHeight: number; hotspots: Hotspot[] }[] };
const lifestyleImages: Record<string, string> = {
  "linden lounge chair": "/assets/look-lifestyle/linden-v2.png", "ellis dining table": "/assets/look-lifestyle/ellis.png",
  "elmstead bed frame": "/assets/look-lifestyle/elmstead.png", "form office desk": "/assets/look-lifestyle/form-v2.png",
};

export function GetTheLookSection({ data }: { data: LookSectionData }) {
  const rail = useRef<HTMLDivElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const anchors = useRef(new Map<string, HTMLButtonElement>());
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [controls, setControls] = useState({ previous: false, next: false });
  const [active, setActive] = useState<Hotspot | null>(null);
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);
  const cancelClose = useCallback(() => { if (closeTimer.current) clearTimeout(closeTimer.current); closeTimer.current = null; }, []);
  const scheduleClose = () => { cancelClose(); closeTimer.current = setTimeout(() => setActive(null), 200); };
  const open = (point: Hotspot) => { cancelClose(); setActive(current => current?.id === point.id ? current : point); };

  useEffect(() => {
    const el = rail.current; if (!el) return;
    const update = () => setControls({ previous: el.scrollLeft > 1, next: el.scrollLeft + el.clientWidth < el.scrollWidth - 1 });
    const observer = new ResizeObserver(update); observer.observe(el); el.addEventListener("scroll", update, { passive: true }); update();
    return () => { observer.disconnect(); el.removeEventListener("scroll", update); };
  }, []);
  useEffect(() => () => cancelClose(), [cancelClose]);
  useLayoutEffect(() => {
    if (!active) { setPosition(null); return; }
    const update = () => {
      const button = anchors.current.get(active.id), panel = popup.current;
      if (!button || !panel) return;
      const anchor = button.getBoundingClientRect(), box = panel.getBoundingClientRect(), gap = 8, margin = 8;
      const width = Math.min(box.width, window.innerWidth - margin * 2);
      const left = Math.max(margin, Math.min(anchor.left + anchor.width / 2 - width / 2, window.innerWidth - width - margin));
      const below = anchor.bottom + gap;
      const top = below + box.height <= window.innerHeight - margin ? below : Math.max(margin, anchor.top - box.height - gap);
      setPosition({ left, top });
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => { window.removeEventListener("resize", update); window.removeEventListener("scroll", update, true); };
  }, [active]);
  useEffect(() => {
    if (!active) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!popup.current?.contains(target) && !anchors.current.get(active.id)?.contains(target)) setActive(null);
    };
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") { anchors.current.get(active.id)?.focus(); setActive(null); } };
    document.addEventListener("pointerdown", onPointerDown); document.addEventListener("keydown", onKeyDown);
    return () => { document.removeEventListener("pointerdown", onPointerDown); document.removeEventListener("keydown", onKeyDown); };
  }, [active]);
  function move(direction: number) { const el = rail.current, card = el?.firstElementChild; if (el && card) el.scrollBy({ left: direction * (card.getBoundingClientRect().width + 12), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" }); }
  if (!data.looks.length) return null;
  return <section aria-labelledby="get-the-look-title" className="bg-white py-8 md:py-10"><div className="sectionarea">
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold tracking-[1.1px] text-[#f15a22]">DESIGN INSPIRATION</p><h2 id="get-the-look-title" className="storefront-section-title mt-1 font-semibold tracking-[-0.035em] text-[#191919]">{data.title}</h2></div><div className="flex gap-2"><button type="button" onClick={() => move(-1)} disabled={!controls.previous} aria-label="Previous look" className="grid size-10 place-items-center rounded-full border border-[#d9d9d9] bg-white transition-colors enabled:hover:border-[#f15a22] enabled:hover:text-[#f15a22] disabled:opacity-35"><ArrowLeft size={18}/></button><button type="button" onClick={() => move(1)} disabled={!controls.next} aria-label="Next look" className="grid size-10 place-items-center rounded-full border border-[#f15a22] bg-white text-[#f15a22] transition-colors enabled:hover:bg-[#fff4ef] disabled:opacity-35"><ArrowRight size={18}/></button></div></div>
    <div ref={rail} className="grid auto-cols-[82%] grid-flow-col snap-x snap-mandatory gap-3 overflow-x-auto pb-2 [scrollbar-width:none] sm:auto-cols-[calc((100%-12px)/2)] lg:auto-cols-[calc((100%-36px)/4)]">
      {data.looks.map(look => { const lifestyle = look.hotspots.length === 1 ? lifestyleImages[look.title.trim().toLowerCase()] : undefined; return <article key={look.id} className="group relative min-w-0 snap-start border border-[#e9e7e3] bg-white transition-colors hover:border-[#d5c4b8]"><div className="relative w-full bg-[#f1efeb]" style={{ aspectRatio: lifestyle ? "4 / 5" : `${look.imageWidth} / ${look.imageHeight}` }}><img src={lifestyle ?? catalogImageUrl(look.imageUrl) ?? ""} alt={look.imageAlt} className={`absolute inset-0 h-full w-full ${lifestyle ? "object-cover" : "object-contain"}`} />
        {look.hotspots.map(point => <div key={point.id} className="absolute z-10" style={{left:`${lifestyle ? 50 : point.x*100}%`,top:`${lifestyle ? 50 : point.y*100}%`}}><button ref={el => { if (el) anchors.current.set(point.id, el); else anchors.current.delete(point.id); }} type="button" onMouseEnter={() => open(point)} onMouseLeave={scheduleClose} onFocus={() => open(point)} onClick={() => open(point)} aria-label={`View ${point.name}`} aria-expanded={active?.id === point.id} aria-controls={active?.id === point.id ? "look-product-popup" : undefined} className="relative grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-[#f15a22]"><span className="absolute size-8 rounded-full bg-white/30"/><span className="relative size-5 rounded-full border-[5px] border-white bg-[#f15a22] shadow"/></button></div>)}
      </div><div className="flex min-h-[68px] items-center justify-between gap-3 px-4 py-4"><p className="text-sm font-medium text-[#242424] sm:text-base">{look.title}</p>{look.hotspots.length === 1 && <Link href={`/products/${encodeURIComponent(look.hotspots[0].slug)}`} aria-label={`View ${look.hotspots[0].name}`} className="grid size-9 shrink-0 place-items-center text-[#f15a22] transition-transform hover:translate-x-1 focus-visible:outline-2 focus-visible:outline-[#f15a22]"><ArrowRight size={20}/></Link>}</div></article>; })}
    </div></div>{active && createPortal(<div id="look-product-popup" ref={popup} onMouseEnter={cancelClose} onMouseLeave={scheduleClose} className="fixed z-[100] w-52 max-w-[calc(100vw-16px)] rounded-lg bg-white p-3 text-[#242424] shadow-xl" style={{ left: position?.left ?? 8, top: position?.top ?? 8, visibility: position ? "visible" : "hidden" }}><button type="button" onClick={() => setActive(null)} aria-label="Close product details" className="absolute right-2 top-1 text-xl leading-none text-[#666]">×</button><div className="flex gap-3 pr-3">{active.image && <img src={catalogImageUrl(active.image)} alt="" className="size-14 shrink-0 rounded object-cover"/>}<div className="min-w-0"><p className="text-sm font-semibold leading-5">{active.name}</p><p className="mt-1 text-xs text-[#777]">{active.variant}</p><p className="mt-1 text-sm font-semibold">{active.isPriceOnRequest ? "Price on request" : `৳${active.price.toLocaleString("en-BD")}`}</p></div></div><Link href={`/products/${encodeURIComponent(active.slug)}`} className="mt-3 inline-block text-sm font-semibold text-[#c9471b] underline underline-offset-2">View product →</Link></div>, document.body)}</section>;
}
