"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { HomePageDesignIcon } from "@/components/home-page/nestt-furniture-home-page-icons";

type Tile = { slug: string; label: string; image: string };

export function ProductCategoryStrip({ tiles, selected, onSelect }: {
  tiles: readonly Tile[];
  selected: readonly string[];
  onSelect: (slug: string) => void;
}) {
  const strip = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ previous: false, next: false });

  useEffect(() => {
    const track = strip.current;
    if (!track) return;
    function sync() {
      if (!track) return;
      setPosition({ previous: track.scrollLeft > 1, next: track.scrollLeft + track.clientWidth < track.scrollWidth - 1 });
    }
    const observer = new ResizeObserver(sync);
    observer.observe(track);
    track.addEventListener("scroll", sync, { passive: true });
    sync();
    return () => {
      observer.disconnect();
      track.removeEventListener("scroll", sync);
    };
  }, [tiles.length]);

  function scroll(direction: number) {
    const track = strip.current;
    const first = track?.firstElementChild;
    if (!track || !first) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollBy({ left: direction * (first.getBoundingClientRect().width + 12), behavior: reducedMotion ? "instant" : "smooth" });
  }

  return (
    <section aria-label="Shop by category" className="relative mb-4 md:mr-2">
      <div id="listing-category-strip" ref={strip}
        className="grid snap-x snap-mandatory auto-cols-[calc((100%-12px)/2)] grid-flow-col gap-3 overflow-x-auto [scrollbar-width:none] md:auto-cols-[calc((100%-36px)/4)]">
        {tiles.map((tile, index) => (
          <button key={tile.slug} type="button" onClick={() => onSelect(tile.slug)} aria-pressed={selected.includes(tile.slug)}
            className="group flex min-w-0 cursor-pointer snap-start flex-col gap-4 text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#f15a22]">
            <div className="relative aspect-[413/551] w-full overflow-hidden bg-[#f5f5f7]">
              {tile.image.startsWith("/") ? (
                <Image src={tile.image} alt="" fill sizes="(min-width: 768px) 25vw, 50vw" loading={index < 4 ? "eager" : "lazy"}
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.025] motion-reduce:transition-none" />
              ) : (
                <img src={tile.image} alt="" loading="lazy" className="size-full object-cover" />
              )}
            </div>
            <span className="inline-flex min-w-0 items-center gap-px text-sm font-medium leading-6 text-[#575757] group-hover:text-[#b2421b] group-aria-pressed:text-[#bc461a] sm:text-base">
              <span className="[overflow-wrap:anywhere] underline">{tile.label}</span>
              <span className="grid size-6 shrink-0 place-items-center"><HomePageDesignIcon name="chevron-right" /></span>
            </span>
          </button>
        ))}
      </div>
      {(["previous", "next"] as const).map((direction) => (
        <button key={direction} type="button" aria-label={direction === "previous" ? "Previous categories" : "Next categories"}
          aria-controls="listing-category-strip" disabled={!position[direction]} onClick={() => scroll(direction === "previous" ? -1 : 1)}
          className={`absolute top-[calc((100%-40px)/2)] z-10 grid h-[60px] w-9 -translate-y-1/2 place-items-center border border-white/40 bg-black/15 backdrop-blur-[2px] enabled:cursor-pointer enabled:hover:bg-black/45 disabled:opacity-75 ${direction === "previous" ? "left-3" : "right-3"}`}>
          <HomePageDesignIcon name="chevron-white" className={direction === "previous" ? "rotate-180" : ""} />
        </button>
      ))}
    </section>
  );
}
