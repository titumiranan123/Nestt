"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Play, Sparkles, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import "./NewlyReleasedShorts.css";

const items = [
  { id: "living-film", image: "/assets/hero/living-room-preview.webp", label: "Watch a living room film", video: "/assets/hero/living-room-video.mp4" },
  { id: "office", image: "/assets/home-sections/office-chairs.webp", label: "Explore office chairs", href: "/products?category=chairs-ottomans" },
  { id: "chair", image: "/assets/products/accent-chair.jpg", label: "Explore chairs", href: "/products?category=chairs-ottomans" },
  { id: "living", image: "/assets/blog/living-room.png", label: "Read our living room guide", href: "/blog/living-room-that-feels-like-home" },
  { id: "dining", image: "/assets/blog/dining-room.png", label: "Read our dining room guide", href: "/blog/choose-the-right-dining-table" },
];

export function NewlyReleasedShorts() {
  const titleId = useId();
  const trackId = useId();
  const track = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [canPrevious, setCanPrevious] = useState(false);
  const [canNext, setCanNext] = useState(true);
  const [videoOpen, setVideoOpen] = useState(false);

  function updateControls() {
    const element = track.current;
    if (!element) return;
    setCanPrevious(element.scrollLeft > 1);
    setCanNext(element.scrollLeft + element.clientWidth < element.scrollWidth - 1);
  }
  useEffect(() => {
    const element = track.current;
    if (!element) return;
    updateControls();
    const observer = new ResizeObserver(updateControls);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  function scroll(direction: number) {
    const element = track.current;
    if (!element) return;
    const card = element.firstElementChild as HTMLElement | null;
    element.scrollBy({ left: direction * ((card?.offsetWidth || element.clientWidth) + 12), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }
  function openVideo() {
    setVideoOpen(true);
    dialog.current?.showModal();
  }

  return <section className={"shorts-section"} aria-labelledby={titleId}>
    <div className="sectionarea">
      <div className={"shorts-heading"}>
        <div><p className={"shorts-eyebrow"}><Sparkles size={13} aria-hidden="true" /> SHORTS</p><h2 id={titleId} className={"shorts-title"}>Newly Released Shorts</h2></div>
        <div className={"shorts-controls"} aria-label="Shorts navigation">
          <button type="button" aria-label="Previous items" aria-controls={trackId} disabled={!canPrevious} onClick={() => scroll(-1)}><ChevronLeft size={16} aria-hidden="true" /></button>
          <button type="button" aria-label="Next items" aria-controls={trackId} disabled={!canNext} onClick={() => scroll(1)}><ChevronRight size={16} aria-hidden="true" /></button>
        </div>
      </div>
      <div id={trackId} className={"shorts-track"} ref={track} onScroll={updateControls}>
        {items.map(item => {
          const picture = <><Image src={item.image} alt="" fill sizes="(max-width: 640px) 72vw, (max-width: 1024px) 42vw, 25vw" className={"shorts-image"} />{item.video && <span className={"shorts-play"} aria-hidden="true"><Play size={17} fill="currentColor" /></span>}</>;
          return item.video ? <button key={item.id} type="button" className={"shorts-card"} aria-label={item.label} aria-haspopup="dialog" onClick={openVideo}>{picture}</button> : <Link key={item.id} className={"shorts-card"} href={item.href!} aria-label={item.label}>{picture}</Link>;
        })}
      </div>
    </div>
    <dialog ref={dialog} className={"shorts-dialog"} aria-label="Living room film" onClose={() => setVideoOpen(false)} onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div className={"shorts-dialogHeader"}><span>Living room film</span><button type="button" aria-label="Close video" onClick={() => dialog.current?.close()}><X size={20} aria-hidden="true" /></button></div>
      {videoOpen && <video src="/assets/hero/living-room-video.mp4" controls autoPlay playsInline className={"shorts-video"} />}
    </dialog>
  </section>;
}
