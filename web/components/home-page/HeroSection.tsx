"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { showProductModal } from "@/components/shared/product-modal";
import { HomePageDesignIcon } from "./nestt-furniture-home-page-icons";

const slides = [
  { image: "/assets/figma-home/room-living.png", alt: "A bright living room with a neutral sofa and a timber coffee table" },
  { image: "/assets/figma-home/hero-banner.png", alt: "Cognac leather sofa with teal cushions beneath framed artwork in a warmly styled living room" },
  { image: "/assets/figma-home/room-dining.png", alt: "A timber dining table in a sunlit room" },
];

const previewPhotos = [
  { image: "/assets/figma-home/hero-preview.png", alt: "A caramel sofa and coffee table in a sunlit living room" },
  ...slides,
];

export function HeroSection() {
  const [activeSlide, setActiveSlide] = useState(1);
  const [previewSlide, setPreviewSlide] = useState(0);
  const previewDialog = useRef<HTMLDialogElement>(null);
  const touchStart = useRef<number | null>(null);

  function changeSlide(index: number) {
    setActiveSlide((index + slides.length) % slides.length);
  }

  return (
    <section
      id="home"
      aria-label="Featured furniture collections"
      aria-roledescription="carousel"
      className="relative isolate h-[900px] w-full overflow-hidden bg-[#292621] text-white max-[767px]:h-[720px]"
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") { event.preventDefault(); changeSlide(activeSlide + 1); }
        if (event.key === "ArrowLeft") { event.preventDefault(); changeSlide(activeSlide - 1); }
      }}
      onTouchStart={(event) => { touchStart.current = event.touches[0].clientX; }}
      onTouchEnd={(event) => {
        if (touchStart.current === null) return;
        const distance = touchStart.current - event.changedTouches[0].clientX;
        if (Math.abs(distance) > 50) changeSlide(activeSlide + (distance > 0 ? 1 : -1));
        touchStart.current = null;
      }}
    >
      {slides.map((slide, index) => (
        <div key={`${slide.image}-${index}`} aria-hidden={activeSlide !== index} className={`absolute inset-0 -z-20 transition-opacity duration-700 motion-reduce:transition-none ${activeSlide === index ? "opacity-100" : "opacity-0"}`}>
          <Image src={slide.image} alt={slide.alt} fill sizes="100vw" loading={index === 1 ? "eager" : "lazy"} preload={index === 1} className="object-cover object-center" />
        </div>
      ))}
      <div className="absolute inset-0 -z-10 bg-black/[0.5904]" />

      <div className="absolute inset-x-0 top-[calc(50%+0.5px)] flex -translate-y-1/2 flex-col items-center gap-[47px] px-5 text-center max-[767px]:gap-8">
        <div className="grid max-w-[686px] gap-7 max-[767px]:gap-5">
          <h1 className="text-[clamp(30px,8.75vw,36px)] font-bold leading-[1.2] text-balance md:text-[48px]">Quality You Can Feel</h1>
          <p className="text-[clamp(18px,4.85vw,20px)] font-extralight leading-[1.4] md:text-[28px]">
            Reimagine your interiors with distinctive furniture,<br className="hidden sm:block" /> inspiring designs, and details.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
          <a href="#recommended" className="inline-flex h-[52px] items-center justify-center bg-[#f15a22] px-5 text-base font-semibold leading-6 transition-colors hover:bg-[#d74a15] active:bg-[#b64012] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:px-6">Shop Now</a>
          <Link href="/room-planner" className="inline-flex h-[52px] items-center justify-center gap-2.5 border border-white/15 bg-black/15 px-5 text-base font-semibold leading-6 transition-colors hover:border-white hover:bg-white/15 active:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:px-[23px]"><span className="grid size-6 place-items-center"><HomePageDesignIcon name="ar-white" /></span>Try AR</Link>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-[17px] flex justify-center pb-1.5 pt-0.5" role="group" aria-label="Choose a featured collection">
        {slides.map((slide, index) => <button key={index} type="button" aria-label={`Show collection ${index + 1}`} aria-pressed={activeSlide === index} onClick={() => changeSlide(index)} className="group flex size-9 cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white sm:size-[22px]"><span className={`size-3.5 rounded-full transition-colors ${activeSlide === index ? "bg-white" : "bg-white/25 group-hover:bg-white/65"}`} /></button>)}
      </div>

      <button type="button" aria-haspopup="dialog" onClick={() => { setPreviewSlide(0); showProductModal(previewDialog.current); }} aria-label="Open living room preview" className="group absolute bottom-[49px] right-[21px] h-[116px] w-[206px] cursor-pointer overflow-hidden bg-white text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white max-[767px]:bottom-16 max-[767px]:h-[82px] max-[767px]:w-[146px]">
        <Image src={previewPhotos[0].image} alt="" width={206} height={206} className="absolute -top-[30%] left-0 aspect-square h-auto w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none" />
        <span className="absolute bottom-[7px] left-[7px] grid size-6 place-items-center bg-black/10"><HomePageDesignIcon name="play" /></span>
      </button>

      <dialog ref={previewDialog} aria-labelledby="room-preview-title" className="product-modal fixed inset-0 m-auto max-h-none w-[min(92%,880px)] max-w-none border-0 bg-[#171817] p-0 text-white shadow-2xl backdrop:bg-black/75" onClick={(event) => { if (event.target === event.currentTarget) previewDialog.current?.close(); }}>
        <div className="flex max-h-[94dvh] flex-col">
          <div className="flex shrink-0 items-center justify-between gap-3 px-4 py-3 sm:px-5 sm:py-4"><h2 id="room-preview-title" className="text-lg font-semibold">A closer look at your next space</h2><button type="button" autoFocus onClick={() => previewDialog.current?.close()} aria-label="Close room preview" className="flex size-10 shrink-0 cursor-pointer items-center justify-center text-3xl hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white">×</button></div>
          <div className="product-modal-scroll" role="region" aria-label="Room preview content" tabIndex={0}>
            <div className="relative aspect-[16/10]"><Image src={previewPhotos[previewSlide].image} alt={previewPhotos[previewSlide].alt} fill sizes="(max-width: 956px) 92vw, 880px" className="object-cover" /></div>
            <div className="flex flex-wrap items-center justify-between gap-2 p-4 sm:gap-4 sm:p-5"><button type="button" onClick={() => setPreviewSlide((previewSlide + 1) % previewPhotos.length)} className="cursor-pointer border border-white/40 px-4 py-2 text-sm hover:bg-white/10">Next room →</button><a href="#recommended" onClick={() => previewDialog.current?.close()} className="cursor-pointer bg-[#f15a22] px-4 py-2 text-sm hover:bg-[#d74a15]">Shop the collection</a></div>
          </div>
        </div>
      </dialog>
    </section>
  );
}
