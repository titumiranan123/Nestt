"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { HomePageDesignIcon } from "./nestt-furniture-home-page-icons";

export function HomePageRecommendedCarousel({
  children,
  title = "Recommended for You",
  headingId = "recommended-title",
  railId = "recommended-products",
  eyebrow = "RECOMMENDED PICKS",
  controlsLabel = railId === "recommended-products" ? "recommended products" : "similar products",
  titleClassName = "tracking-[-0.035em]",
}: {
  children: ReactNode;
  title?: string;
  headingId?: string;
  railId?: string;
  eyebrow?: string;
  controlsLabel?: string;
  titleClassName?: string;
}) {
  const rail = useRef<HTMLDivElement>(null);
  const [{ previous, next }, setControls] = useState({ previous: false, next: false });

  useEffect(() => {
    const track = rail.current;
    if (!track) return;
    function update() {
      if (!track) return;
      setControls({
        previous: track.scrollLeft > 1,
        next: track.scrollLeft + track.clientWidth < track.scrollWidth - 1,
      });
    }
    const observer = new ResizeObserver(update);
    observer.observe(track);
    track.addEventListener("scroll", update, { passive: true });
    update();
    return () => {
      observer.disconnect();
      track.removeEventListener("scroll", update);
    };
  }, []);

  function move(direction: -1 | 1) {
    const track = rail.current;
    const card = track?.firstElementChild;
    if (!track || !card) return;
    const distance = card.getBoundingClientRect().width + 12;
    track.scrollBy({
      left: direction * distance,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  return (
    <>
      <div className="mb-6 flex items-end justify-between gap-3 sm:mb-8">
        <div className="grid min-w-0 gap-1">
          {eyebrow && <p className="flex items-center gap-1.5 text-[11px] font-bold leading-[17px] tracking-[1.1px] text-[#f15a22]">
            <HomePageDesignIcon name="sparkles" /> {eyebrow}
          </p>}
          <h2 id={headingId} className={`storefront-section-title font-semibold text-[#2c292a] ${titleClassName}`}>{title}</h2>
        </div>
        <div className="flex shrink-0 gap-2">
          <button type="button" aria-label={`Previous ${controlsLabel}`} aria-controls={railId} disabled={!previous}
            className="grid size-10 place-items-center rounded border border-[#e5e5ea] enabled:hover:bg-[#f5f5f5] disabled:opacity-50 sm:size-9"
            onClick={() => move(-1)}><HomePageDesignIcon name="carousel-prev" /></button>
          <button type="button" aria-label={`Next ${controlsLabel}`} aria-controls={railId} disabled={!next}
            className="grid size-10 place-items-center rounded border border-[#e5e5ea] enabled:hover:bg-[#f5f5f5] disabled:opacity-50 sm:size-9"
            onClick={() => move(1)}><HomePageDesignIcon name="carousel-next" /></button>
        </div>
      </div>
      <div id={railId} ref={rail}
        className="grid auto-cols-[calc((100%-12px)/2)] grid-flow-col gap-3 overflow-x-auto [scrollbar-width:none] sm:auto-cols-[calc((100%-24px)/3)] lg:auto-cols-[calc((100%-36px)/4)] 2xl:auto-cols-[calc((100%-48px)/5)] snap-x snap-mandatory">
        {children}
      </div>
    </>
  );
}
