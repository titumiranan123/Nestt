"use client";

import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { ProductBadges } from "@/components/shared/ProductBadges";
import { money } from "@/lib/account/data";
import { catalogImageUrl, defaultVariant, purchaseLimit, variantImage, type ProductDetail } from "@/lib/catalog";
import { ProductIcon } from "./ProductDetailsIcons";

export function ProductCollectionSection({ pairs, designPreview }: { pairs: NonNullable<ProductDetail["pairSources"]>; designPreview: boolean }) {
  const { items, addItem } = useCart();
  const [error, setError] = useState("");
  const [previewNotice, setPreviewNotice] = useState("");
  const cards = pairs.flatMap(({ heading, pairedProduct: product }) => {
    const variant = defaultVariant(product);
    const stock = purchaseLimit(product, variant);
    const amount = Number(variant?.price);
    return variant && (designPreview || (stock > 0 && Number.isFinite(amount) && amount > 0))
      ? [{ heading, product, variant, stock, amount }]
      : [];
  });
  if (!cards.length) return null;

  return (
    <section id="complete-the-room" className="mt-6 rounded-lg border border-[#d0d0d0] bg-white p-5 lg:mt-[34px]">
      <h2 className="text-lg font-bold leading-6">Complete the look</h2>
      <div className="mt-5 grid gap-4">
        {cards.map(({ product, variant, stock, amount }) => {
          const media = variantImage(variant);
          const image = catalogImageUrl(media?.url);
          const rating = Number(product.avgRating);
          const inCart = items.find((item) => "variantId" in item && item.variantId === variant.id)?.quantity ?? 0;

          return (
            <article key={product.id} className="flex min-w-0 items-center gap-3">
              <Link href={designPreview ? "/products" : variant.slug ? `/products/${encodeURIComponent(variant.slug)}` : `/products/${encodeURIComponent(product.slug)}?variant=${encodeURIComponent(variant.id)}`} prefetch={false} className="flex min-w-0 flex-1 items-center gap-3 hover:underline">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded bg-[#f7f7f7] sm:h-24 sm:w-24">
                  {image && <img src={image} alt={media?.alt ?? ""} loading="lazy" className="size-full object-contain" />}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold lg:text-base">{product.name}</h3>
                  <ProductBadges product={product} className="mt-1" />
                  {!designPreview && <p className="text-xs text-[#707070]">{variant.name}</p>}
                  {rating > 0 && !!product.totalReviews && <p className="mt-0.5 flex items-center gap-1 text-xs text-[#707070] lg:text-sm"><span aria-hidden="true" className="text-[22px] leading-none text-[#f79900]">★</span> <strong className="text-[#191919]">{rating.toFixed(1)}</strong> ({product.totalReviews} reviews)</p>}
                  <p className="mt-1 text-base font-bold text-[#f15a22]">
                    {product.isPriceOnRequest ? "Price on request" : money(amount).replace("৳", "৳ ")}
                  </p>
                </div>
              </Link>
              <button type="button" aria-label={`Add ${product.name} to cart`} disabled={stock <= inCart}
                onClick={() => {
                  if (designPreview) {
                    setPreviewNotice(`Design preview · ${product.name} selected.`);
                    return;
                  }
                  try {
                    addItem(variant.id, 1, stock);
                    setError("");
                  } catch (error) {
                    setError(error instanceof Error ? error.message : "Could not add this item to your cart.");
                  }
                }}
                className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-[#f15a22] bg-white text-[#f15a22] hover:bg-[#fff1eb] disabled:cursor-default disabled:border-[#ddd] disabled:text-[#777]">
                <span className="relative">
                  <ProductIcon kind="cart" className="size-5" />
                  <span aria-hidden="true" className="absolute -bottom-0.5 -right-1 flex size-2.5 items-center justify-center rounded-full border border-current bg-white text-[9px] font-bold leading-none">+</span>
                </span>
              </button>
            </article>
          );
        })}
      </div>
      {error && <p role="alert" className="mt-2 text-[11px] text-[#a04433]">{error}</p>}
      {previewNotice && <p role="status" className="mt-2 text-[11px] text-[#575757]">{previewNotice}</p>}
    </section>
  );
}
