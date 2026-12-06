"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { showProductModal } from "@/components/shared/product-modal";
import { HomePageDesignIcon } from "./nestt-furniture-home-page-icons";
import styles from "./HeroSection.module.css";

export type HeroSlide = { id: string; type: "IMAGE" | "VIDEO"; url: string; alt: string; title?: string | null; subtitle?: string | null; description?: string | null; buttonText?: string | null; brand?: string | null; href: string };

export function HeroSection({ slides }: { slides: HeroSlide[] }) {
  const [navigation, setNavigation] = useState({ active: 0, previous: null as number | null, direction: 1, sequence: 0 });
  const activeSlide = navigation.active;
  const [previewSlide, setPreviewSlide] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const previewDialog = useRef<HTMLDialogElement>(null);
  const touchStart = useRef<number | null>(null);
  useEffect(() => {
    if (slides.length < 2 || hovered || focused || previewOpen) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) return;
    const timer = window.setTimeout(() => setNavigation((current) => ({ active: (current.active + 1) % slides.length, previous: current.active, direction: 1, sequence: current.sequence + 1 })), 6000);
    return () => window.clearTimeout(timer);
  }, [slides.length, activeSlide, hovered, focused, previewOpen]);

  useEffect(() => {
    if (navigation.previous === null) return;
    const timer = window.setTimeout(() => setNavigation((current) => current.sequence === navigation.sequence ? { ...current, previous: null } : current), 850);
    return () => window.clearTimeout(timer);
  }, [navigation.previous, navigation.sequence]);

  if (!slides.length) return null;
  const active = slides[activeSlide] ?? slides[0];
  const preview = slides[previewSlide] ?? slides[0];
  function changeSlide(index: number) {
    const target = (index + slides.length) % slides.length;
    if (target === activeSlide) return;
    const direction = index === activeSlide + 1 ? 1 : index === activeSlide - 1 ? -1 : target > activeSlide ? 1 : -1;
    setNavigation((current) => ({ active: target, previous: current.active, direction, sequence: current.sequence + 1 }));
  }

  return (
    <section id="home" aria-label="Featured furniture collections" aria-roledescription="carousel"
      className="relative isolate h-[900px] w-full overflow-hidden bg-[#292621] text-white max-[767px]:h-[720px]"
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
      onKeyDown={(event) => { if (event.key === "ArrowRight") { event.preventDefault(); changeSlide(activeSlide + 1); } if (event.key === "ArrowLeft") { event.preventDefault(); changeSlide(activeSlide - 1); } }}
      onTouchStart={(event) => { touchStart.current = event.touches[0].clientX; }}
      onTouchEnd={(event) => { if (touchStart.current === null) return; const distance = touchStart.current - event.changedTouches[0].clientX; if (Math.abs(distance) > 50) changeSlide(activeSlide + (distance > 0 ? 1 : -1)); touchStart.current = null; }}>
      {slides.map((slide, index) => {
        const isActive = index === activeSlide;
        const isPrevious = index === navigation.previous;
        if (!isActive && !isPrevious) return null;
        const animation = navigation.previous === null ? "" : isActive
          ? navigation.direction === 1 ? styles.enterNext : styles.enterPrevious
          : navigation.direction === 1 ? styles.exitNext : styles.exitPrevious;
        return (
          <div key={`${slide.id}-${navigation.sequence}`} aria-hidden={!isActive} className={`absolute inset-0 ${isActive ? "-z-[19]" : "-z-20"} ${animation}`}>
            {slide.type === "VIDEO" ? <video src={slide.url} autoPlay muted loop playsInline aria-label={slide.alt || undefined} className="h-full w-full object-cover" /> :
              <Image src={slide.url} alt={slide.alt} fill sizes="100vw" preload={index === 0} unoptimized={!slide.url.startsWith("/")} className="object-cover object-center" />}
          </div>
        );
      })}
      <div className="absolute inset-0 -z-10 bg-black/[0.5904]" />
      <div className="absolute inset-x-0 top-[calc(50%+0.5px)] flex -translate-y-1/2 flex-col items-center gap-8 px-5 text-center max-[767px]:gap-8">
        <div key={active.id} className={`grid max-w-[686px] gap-7 max-[767px]:gap-5 ${navigation.sequence ? styles.copyEnter : ""}`}>
          {active.brand && <p className="text-sm font-semibold uppercase tracking-wider">{active.brand}</p>}
          {active.subtitle && <p className="text-lg">{active.subtitle}</p>}
          {active.title && <h1 className="text-[clamp(30px,8.75vw,36px)] font-bold leading-[1.2] text-balance md:text-[48px]">{active.title}</h1>}
          {active.description && <p className="text-[clamp(18px,4.85vw,20px)] font-extralight leading-[1.4] md:text-[28px]">{active.description}</p>}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
          {active.buttonText && <Link href={active.href} className="inline-flex h-[52px] items-center justify-center bg-[#f15a22] px-5 text-base font-semibold leading-6 hover:bg-[#d74a15] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:px-6">{active.buttonText}</Link>}
          <Link href="/room-planner" className="inline-flex h-[52px] items-center justify-center gap-2.5 border border-white/15 bg-black/15 px-5 text-base font-semibold leading-6 hover:border-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:px-[23px]"><span className="grid size-6 place-items-center"><HomePageDesignIcon name="ar-white" /></span>Try AR</Link>
        </div>
      </div>
      {slides.length > 1 && <div className="absolute inset-x-0 bottom-[17px] flex justify-center pb-1.5 pt-0.5" role="group" aria-label="Choose a featured collection">{slides.map((slide, index) => <button key={slide.id} type="button" aria-label={`Show collection ${index + 1}`} aria-pressed={activeSlide === index} onClick={() => changeSlide(index)} className="group flex size-9 cursor-pointer items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white sm:size-[22px]"><span className={`size-3.5 rounded-full ${activeSlide === index ? "bg-white" : "bg-white/25 group-hover:bg-white/65"}`} /></button>)}</div>}
      <button type="button" aria-haspopup="dialog" onClick={() => { setPreviewSlide(activeSlide); setPreviewOpen(true); showProductModal(previewDialog.current); }} aria-label="Open hero preview" className="group absolute bottom-[49px] right-[21px] h-[116px] w-[206px] cursor-pointer overflow-hidden bg-[#292621] text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white max-[767px]:bottom-16 max-[767px]:h-[82px] max-[767px]:w-[146px]">
        {active.type === "IMAGE" ? <Image src={active.url} alt="" fill sizes="206px" unoptimized={!active.url.startsWith("/")} className="object-cover" /> : <video src={active.url} muted playsInline preload="metadata" className="h-full w-full object-cover" />}
        <span className="absolute bottom-[7px] left-[7px] grid size-6 place-items-center bg-black/40"><HomePageDesignIcon name="play" /></span>
      </button>
      <dialog ref={previewDialog} onClose={() => setPreviewOpen(false)} aria-labelledby="room-preview-title" className="product-modal fixed inset-0 m-auto max-h-none w-[min(92%,880px)] max-w-none border-0 bg-[#171817] p-0 text-white shadow-2xl backdrop:bg-black/75" onClick={(event) => { if (event.target === event.currentTarget) previewDialog.current?.close(); }}>
        <div className="flex max-h-[94dvh] flex-col"><div className="flex shrink-0 items-center justify-between gap-3 px-4 py-3 sm:px-5 sm:py-4"><h2 id="room-preview-title" className="text-lg font-semibold">A closer look at your next space</h2><button type="button" autoFocus onClick={() => previewDialog.current?.close()} aria-label="Close room preview" className="flex size-10 shrink-0 cursor-pointer items-center justify-center text-3xl hover:bg-white/10">×</button></div>
          <div className="product-modal-scroll" role="region" aria-label="Room preview content" tabIndex={0}><div className="relative aspect-[16/10]">{preview.type === "IMAGE" ? <Image src={preview.url} alt={preview.alt} fill sizes="(max-width: 956px) 92vw, 880px" unoptimized={!preview.url.startsWith("/")} className="object-cover" /> : <video key={preview.id} src={preview.url} controls playsInline className="h-full w-full object-contain" />}</div>
            <div className="flex flex-wrap items-center justify-between gap-2 p-4 sm:gap-4 sm:p-5">{slides.length > 1 && <button type="button" onClick={() => setPreviewSlide((previewSlide + 1) % slides.length)} className="cursor-pointer border border-white/40 px-4 py-2 text-sm hover:bg-white/10">Next room →</button>}{preview.buttonText && <Link href={preview.href} onClick={() => previewDialog.current?.close()} className="cursor-pointer bg-[#f15a22] px-4 py-2 text-sm hover:bg-[#d74a15]">{preview.buttonText}</Link>}</div>
          </div></div>
      </dialog>
    </section>
  );
}
