import Image from "next/image";
import Link from "next/link";
import type { MouseEventHandler, ReactNode, Ref } from "react";
import { HomePageDesignIcon } from "@/components/home-page/nestt-furniture-home-page-icons";
import type { ProductBadgeFlags } from "@/lib/catalog";
import { ProductBadges } from "./ProductBadges";

type StorefrontProductCardProps = ProductBadgeFlags & {
  title: string;
  href: string;
  image?: string;
  imageAlt?: string;
  cropDesignImage?: boolean;
  has3d?: boolean;
  hasAr?: boolean;
  tag?: string;
  accent?: boolean;
  rating: number;
  reviews: number;
  price: string;
  detail?: string;
  finishes: readonly (readonly [color: string, label: string])[];
  roundFinishes?: boolean;
  children?: ReactNode;
  cardRef?: Ref<HTMLElement>;
  onLinkClick?: MouseEventHandler<HTMLAnchorElement>;
};

export function StorefrontProductCard({
  title, href, image, imageAlt = "", cropDesignImage, has3d, hasAr, isNewArrival, isBestSeller,
  tag, accent, rating, reviews, price, detail, finishes, roundFinishes, children, cardRef, onLinkClick,
}: StorefrontProductCardProps) {
  const hasRating = rating > 0 && reviews > 0;

  return (
    <article ref={cardRef} className="group relative flex min-w-0 snap-start flex-col border border-[#e5e5ea] bg-white p-2.5 shadow-[0_1px_1px_rgba(0,0,0,0.05)] transition-colors hover:border-[#b8ada5] sm:p-[13px]">
      <div className="relative aspect-[4/5] overflow-hidden bg-[#f5f5f7]">
        {image && (cropDesignImage ? (
          <Image src={image} alt={imageAlt} width={512} height={279}
            className="absolute left-[-64.7%] top-0 h-full w-[229.39%] max-w-none" />
        ) : (
          <img src={image} alt={imageAlt} loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.025] motion-reduce:transition-none" />
        ))}
        {has3d && (
          <div className="absolute left-2.5 top-2.5 grid w-max gap-1 text-[9px] font-bold leading-[13.5px] text-white">
            <span className="flex items-center gap-1 bg-[#f15a22] px-2 py-0.5"><HomePageDesignIcon name="view-3d-small" />3D</span>
            {hasAr && <span className="flex items-center gap-1 bg-[#191919] px-2 py-0.5"><HomePageDesignIcon name="view-ar-small" />AR</span>}
          </div>
        )}
        {(tag || isNewArrival || isBestSeller) && (
          <div className="absolute inset-x-2.5 bottom-4 flex flex-wrap items-center gap-1">
            <ProductBadges product={{ isNewArrival, isBestSeller }} />
            {tag && <span className={`max-w-full truncate px-2 py-0.5 text-[10px] font-semibold leading-[15px] ${accent ? "rounded bg-[#fff1f1] text-[#f15a22]" : "bg-white text-[#191919]"}`}>
              {tag}
            </span>}
          </div>
        )}
      </div>
      <h3 className="mt-3 min-h-[21px] text-sm font-bold leading-[21px] text-[#191919] [overflow-wrap:anywhere] group-hover:text-[#aa3d16]">
        <Link href={href} prefetch={false} onClick={onLinkClick}
          onAuxClick={onLinkClick ? (event) => { if (event.button === 1) onLinkClick(event); } : undefined}
          className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-[#f15a22]">{title}</Link>
      </h3>
      <p className="mt-1 flex min-h-4 items-center gap-1.5 text-[11px] leading-4 text-[#727272]">
        <HomePageDesignIcon name="rating-star" className={hasRating ? "" : "grayscale"} />
        {hasRating ? <><strong className="text-xs text-[#191919]">{rating.toFixed(1)}</strong><span>({reviews} reviews)</span></> : "No reviews yet"}
      </p>
      <div className="mt-auto pt-3">
        <div className="flex min-h-[50px] flex-wrap items-start justify-between gap-1 border-t border-[#e5e5ea] pt-2.5 sm:flex-nowrap sm:items-center">
          <div className="min-w-0 basis-full sm:basis-auto">
            <p className="text-base font-extrabold leading-6">{price}</p>
            {detail && <p className="line-clamp-2 text-[11px] leading-4 text-[#727272] sm:line-clamp-1 sm:text-[10px] sm:leading-[15px]">{detail}</p>}
          </div>
          {finishes.length > 0 && (
            <ul aria-label="Available finishes" className="flex shrink-0 gap-1">
              {finishes.map(([color, label]) => <li key={color} aria-label={label} title={label}
                className={`size-4 border border-white shadow-sm ${roundFinishes ? "rounded-full" : ""}`} style={{ backgroundColor: color }} />)}
            </ul>
          )}
        </div>
      </div>
      {children}
    </article>
  );
}

export function StorefrontCardSampleHeart() {
  return <span className="pointer-events-none absolute right-[20px] top-[20px] grid size-8 place-items-center rounded-full bg-white/90 shadow-md sm:right-[23px] sm:top-[23px]">
    <HomePageDesignIcon name="heart" />
  </span>;
}
