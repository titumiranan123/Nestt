import Image from "next/image";
import Link from "next/link";
import { HomePageWishlistButton } from "@/components/home-page/HomePageWishlistButton";
import { HomePageDesignIcon } from "@/components/home-page/nestt-furniture-home-page-icons";
import type { ProductBadgeFlags } from "@/lib/catalog";
import { homePageFont } from "@/lib/fonts";
import { ProductBadges } from "./ProductBadges";

const tagStyles = {
  neutral: "bg-[#f5f5f7] text-[#191919]",
  accent: "bg-[#fff1f1] text-[#f15a22]",
  "rounded-accent": "rounded-[4px] bg-[#fff1f1] text-[#f15a22]",
};

type NewProductCardProps = ProductBadgeFlags & {
  title: string;
  href: string;
  image?: string;
  imageAlt?: string;
  cropDesignImage?: boolean;
  has3d?: boolean;
  hasAr?: boolean;
  tag?: string;
  tagStyle?: keyof typeof tagStyles;
  rating: number;
  reviews: number;
  price: string;
  detail?: string;
  finishes: readonly (readonly [color: string, label: string])[];
  variantId?: string;
  showWishlistPreview?: boolean;
};

export function NewProductCard({
  title, href, image, imageAlt = "", cropDesignImage, has3d, hasAr, isNewArrival, isBestSeller, tag, tagStyle = "neutral",
  rating, reviews, price, detail, finishes, variantId, showWishlistPreview,
}: NewProductCardProps) {
  const hasRating = Number.isFinite(rating) && rating > 0 && reviews > 0;

  return (
    <article className={`${homePageFont.className} group relative flex min-w-0 snap-start flex-col border border-[#e5e5ea] bg-white p-2.5 text-[#191919] drop-shadow-[0_1px_1px_rgba(0,0,0,0.05)] transition-colors [font-variation-settings:'opsz'_14] hover:border-[#b8ada5] sm:p-[13px]`}>
      <div className="relative aspect-[4/5] overflow-clip bg-[#f5f5f7]">
        {image && (cropDesignImage ? (
          <Image src={image} alt={imageAlt} width={512} height={279} unoptimized
            className="absolute -left-[64.7%] top-0 h-full w-[229.39%] max-w-none" />
        ) : (
          <img src={image} alt={imageAlt} loading="lazy" className="size-full object-cover" />
        ))}

        {(has3d || hasAr) && (
          <div className={`absolute left-2.5 top-2.5 grid gap-1 text-[9px] font-bold leading-[13.5px] text-white ${hasAr ? "w-[41.8px]" : "w-[40.8px]"}`}>
            {has3d && (
              <span className="flex h-[18px] items-center gap-1 bg-[#f15a22] px-2 drop-shadow-[0_1px_1px_rgba(0,0,0,0.05)]">
                <HomePageDesignIcon name="view-3d-small" className="h-[5.6375px] w-[8.8px]" />3D
              </span>
            )}
            {hasAr && (
              <span className="flex h-[18px] items-center gap-1 bg-[#191919] px-2 drop-shadow-[0_1px_1px_rgba(0,0,0,0.05)]">
                <HomePageDesignIcon name="view-ar-small" className="size-[8.8px]" />AR
              </span>
            )}
          </div>
        )}

        {(tag || isNewArrival || isBestSeller) && (
          <div className="absolute inset-x-[11px] bottom-[15.75px] flex flex-wrap items-center gap-1">
            <ProductBadges product={{ isNewArrival, isBestSeller }} />
            {tag && <span className={`max-w-full truncate px-2 py-0.5 text-[10px] font-semibold leading-[15px] ${tagStyles[tagStyle]}`}>
              {tag}
            </span>}
          </div>
        )}

        {variantId ? (
          <div className="pointer-events-none absolute inset-0 z-10 [&_button]:pointer-events-auto [&_button_img]:h-[13.05px] [&_button_img]:w-[14.4px]">
            <HomePageWishlistButton key={variantId} variantId={variantId} productName={title} />
          </div>
        ) : showWishlistPreview && (
          <span aria-hidden="true" className="pointer-events-none absolute top-2.5 right-2.5 grid size-8 place-items-center rounded-full bg-white/90 shadow-md">
            <HomePageDesignIcon name="heart" className="h-[13.05px] w-[14.4px]" />
          </span>
        )}
      </div>

      <h3 className="mt-3 text-sm font-bold leading-[21px] [overflow-wrap:anywhere] group-hover:text-[#aa3d16]">
        <Link href={href} prefetch={false} className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-[#f15a22]">
          {title}
        </Link>
      </h3>
      <p className="mt-1 flex min-h-4 items-center gap-1.5 text-[11px] leading-4 text-[#727272]">
        <HomePageDesignIcon name="rating-star" className={`h-[11.25px] w-3 ${hasRating ? "" : "grayscale"}`} />
        {hasRating ? (
          <><strong className="text-xs text-[#191919]">{rating.toFixed(1)}</strong><span>({reviews} reviews)</span></>
        ) : "No reviews yet"}
      </p>

      <div className="mt-auto pt-3">
        <div className="flex min-h-[50px] flex-wrap items-center justify-between gap-1 border-t border-[#e5e5ea] pt-2.5 sm:flex-nowrap">
          <div className="min-w-0 basis-full sm:basis-auto">
            <p className="text-base font-extrabold leading-6">{price}</p>
            {detail && <p className="line-clamp-2 text-[11px] leading-4 text-[#727272] sm:line-clamp-1 sm:text-[10px] sm:leading-[15px]">{detail}</p>}
          </div>
          {finishes.length > 0 && (
            <ul aria-label="Available finishes" className="flex shrink-0 gap-1">
              {finishes.map(([color, label]) => (
                <li key={color} aria-label={label} title={label} className="size-4 border border-white shadow-[0_1px_2px_rgba(0,0,0,0.05)]" style={{ backgroundColor: color }} />
              ))}
            </ul>
          )}
        </div>
      </div>
    </article>
  );
}
