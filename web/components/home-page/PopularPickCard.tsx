"use client";

import Link from "next/link";
import { useState } from "react";
import { HomePageWishlistButton } from "./HomePageWishlistButton";
import { HomePageDesignIcon } from "./nestt-furniture-home-page-icons";
import { ProductBadges } from "@/components/shared/ProductBadges";
import { catalogImageUrl, variantImage, type ProductVariant } from "@/lib/catalog";
import { money } from "@/lib/account/data";

type ColorVariant = { id: string; label: string; swatch: string; variant: ProductVariant };
type PopularPickCardProps = {
  name: string;
  slug: string;
  initialVariant: ProductVariant;
  colors: ColorVariant[];
  isNewArrival?: boolean;
  isBestSeller?: boolean;
  isPriceOnRequest?: boolean;
  hasAr?: boolean;
  previewHref?: string;
};

export function PopularPickCard({ name, slug, initialVariant, colors, isNewArrival, isBestSeller, isPriceOnRequest, hasAr, previewHref }: PopularPickCardProps) {
  const [selectedId, setSelectedId] = useState(initialVariant.id);
  const variant = colors.find((color) => color.variant.id === selectedId)?.variant ?? initialVariant;
  const media = variantImage(variant);
  const price = Number(variant.price);
  const href = previewHref ?? (variant.slug ? `/products/${encodeURIComponent(variant.slug)}` : `/products/${encodeURIComponent(slug)}?variant=${encodeURIComponent(variant.id)}`);
  const selectedColor = colors.find((color) => color.variant.id === variant.id);

  return <article className="group relative flex min-w-0 snap-start flex-col border border-[#e5e5ea] bg-white p-2.5 text-[#191919] shadow-sm transition-colors hover:border-[#b8ada5] sm:p-[13px]">
    <div className="relative aspect-[4/5] overflow-hidden bg-[#f5f5f7]">
      <Link href={href} prefetch={false} aria-label={`View ${name}`} className="absolute inset-0">
        {catalogImageUrl(media?.url) && <img src={catalogImageUrl(media?.url)} alt={media?.alt ?? ""} loading="lazy" className="size-full object-cover" />}
      </Link>
      <div className="pointer-events-none absolute left-2.5 top-2.5 flex max-w-[calc(100%-60px)] flex-col items-start gap-1">
        <ProductBadges product={{ isNewArrival, isBestSeller }} />
        {hasAr && variant.id === initialVariant.id && <div className="flex gap-1 text-[9px] font-bold text-white"><span className="flex items-center gap-1 bg-[#f15a22] px-2 py-0.5"><HomePageDesignIcon name="view-3d-small" />3D</span><span className="flex items-center gap-1 bg-[#191919] px-2 py-0.5"><HomePageDesignIcon name="view-ar-small" />AR</span></div>}
      </div>
      {!previewHref && <div className="pointer-events-none absolute inset-0 [&_button]:pointer-events-auto"><HomePageWishlistButton key={variant.id} variantId={variant.id} productName={name} /></div>}
    </div>
    <h3 className="mt-3 text-base font-bold leading-6 [overflow-wrap:anywhere] group-hover:text-[#aa3d16] sm:text-lg"><Link href={href} prefetch={false} className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f15a22]">{name}</Link></h3>
    <p className="mt-2 text-lg font-extrabold leading-7 sm:text-xl">{isPriceOnRequest ? "Price on request" : Number.isFinite(price) ? money(price).replace("৳", "৳ ") : "Price unavailable"}</p>
    {colors.length > 0 && <div className="mt-auto pt-3"><div role="group" aria-label={`Available colors for ${name}`} className="flex flex-wrap gap-2">{colors.map((color) => <button key={color.id} type="button" onClick={() => setSelectedId(color.variant.id)} aria-label={color.label} aria-pressed={selectedColor?.id === color.id} title={color.label} className="grid size-8 place-items-center rounded-full border border-[#ddd] bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f15a22] aria-pressed:border-[#f15a22]"><span className="size-5 rounded-full border border-black/10" style={{ backgroundColor: color.swatch }} /></button>)}</div></div>}
  </article>;
}
