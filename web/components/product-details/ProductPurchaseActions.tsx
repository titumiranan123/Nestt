"use client";

import Link from "next/link";
import { Minus, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { AccountApiError, accountApi } from "@/lib/account/api";
import { money } from "@/lib/account/data";
import { purchaseLimit, type ProductDetail, type ProductDetailVariant } from "@/lib/catalog";
import { trackRecommendationEvent } from "@/lib/recommendation-events";
import { ProductCollectionSection } from "./ProductCollectionSection";
import { ProductIcon } from "./ProductDetailsIcons";
import { previewPrices } from "./product-details-data";

export function ProductPurchaseActions({ product, variant, designPreview, recommendationTracking }: {
  product: ProductDetail; variant?: ProductDetailVariant; designPreview: boolean; recommendationTracking: boolean;
}) {
  const { items, addItem } = useCart();
  const [requestedQuantity, setQuantity] = useState(1);
  const [cartError, setCartError] = useState("");
  const [previewNotice, setPreviewNotice] = useState("");
  const [saved, setSaved] = useState<Set<string>>(() => new Set());
  const [wishError, setWishError] = useState<"signin" | "retry">();
  const [wishPending, setWishPending] = useState(!designPreview);
  const saving = useRef(false);
  const stock = purchaseLimit(product, variant);
  const inCart = items.find((item) => "variantId" in item && item.variantId === variant?.id)?.quantity ?? 0;
  const available = Math.max(0, stock - inCart);
  const quantity = Math.min(requestedQuantity, Math.max(1, available));
  const isSaved = !!variant && saved.has(variant.id);
  const price = Number(variant?.price);
  const guarantee = product.guaranteeLabel || (product.guaranteeDays ? `${product.guaranteeDays}-day guarantee` : "");
  const guaranteeUrl = product.guaranteeUrl?.trim();
  const guaranteeHref = guaranteeUrl && /^(https?:\/\/|\/(?!\/))/i.test(guaranteeUrl) ? guaranteeUrl : undefined;

  useEffect(() => {
    setQuantity(1);
    setCartError("");
    setWishError(undefined);
  }, [variant?.id]);

  useEffect(() => {
    if (designPreview) return;
    let active = true;
    void accountApi.wishlist()
      .then((items) => { if (active) setSaved(new Set(items.map((item) => item.variantId))); })
      .catch(() => {})
      .finally(() => { if (active) setWishPending(false); });
    return () => { active = false; };
  }, [designPreview]);

  async function toggleWishlist() {
    if (!variant || saving.current || wishPending) return;
    if (designPreview) {
      setSaved((current) => {
        const next = new Set(current);
        if (next.has(variant.id)) next.delete(variant.id);
        else next.add(variant.id);
        return next;
      });
      return;
    }
    saving.current = true;
    setWishPending(true);
    setWishError(undefined);
    const { id } = variant;
    try {
      if (isSaved) await accountApi.removeWish(id);
      else await accountApi.saveWish(id);
      setSaved((current) => {
        const next = new Set(current);
        if (isSaved) next.delete(id);
        else next.add(id);
        return next;
      });
    } catch (error) {
      setWishError(error instanceof AccountApiError && error.status === 401 ? "signin" : "retry");
    } finally {
      saving.current = false;
      setWishPending(false);
    }
  }

  function addToCart() {
    if (!variant || available < quantity) return;
    if (designPreview) {
      setPreviewNotice(`Design preview Â· ${quantity} ${quantity === 1 ? "item" : "items"} selected.`);
      setQuantity(1);
      return;
    }
    try {
      addItem(variant.id, quantity, stock);
      if (recommendationTracking) {
        trackRecommendationEvent({ kind: "add_to_cart", productId: product.id, variantId: variant.id });
      }
      setCartError("");
      setQuantity(1);
    } catch (error) {
      setCartError(error instanceof Error ? error.message : "Could not add this item to your cart.");
    }
  }

  return <>
      <div className="mt-3 flex min-h-10 flex-wrap items-center justify-between gap-x-2 gap-y-1 lg:mt-4">
        <div className="flex flex-wrap items-center gap-2">
          <strong className="text-xl font-bold leading-tight lg:text-2xl">
            {product.isPriceOnRequest ? "Price on request" : Number.isFinite(price) ? money(price).replace("৳", "৳ ") : "Price unavailable"}
          </strong>
          {designPreview && <>
            <s className="text-xs text-[#727272]">{money(previewPrices.previous).replace("৳", "৳ ")}</s>
            <span className="bg-[#fff1f1] px-1.5 py-0.5 text-[10px] font-bold leading-[15px] text-[#f15a22]">{previewPrices.savings}</span>
          </>}
        </div>
        {variant && !product.isPriceOnRequest && <div className="ml-auto flex items-center gap-2 text-[12px] text-[#303030] lg:text-sm">
          <span>QTY:</span>
          <div className="flex h-10 items-center bg-[#f7f7f7] text-[#222]">
            <button type="button" aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => setQuantity(quantity - 1)}
              className="flex h-full w-10 items-center justify-center text-[#666] enabled:hover:bg-[#ececec] disabled:cursor-default disabled:text-[#939393]"><Minus aria-hidden="true" className="size-4" /></button>
            <span aria-live="polite" className="grid h-full min-w-9 place-items-center border border-[#e5e5ea] bg-white text-sm lg:min-w-10 lg:text-base">{String(quantity).padStart(2, "0")}</span>
            <button type="button" aria-label="Increase quantity" disabled={quantity >= available} onClick={() => setQuantity(quantity + 1)}
              className="flex h-full w-10 items-center justify-center text-[#666] enabled:hover:bg-[#ececec] disabled:cursor-default disabled:text-[#939393]"><Plus aria-hidden="true" className="size-4" /></button>
          </div>
        </div>}
      </div>

      <div className="mt-3 flex gap-2 lg:mt-5 lg:gap-3">
        <button type="button" onClick={addToCart} disabled={!variant || !available || !Number.isFinite(price)}
          className="h-11 flex-1 cursor-pointer bg-[#f15a22] px-3 text-base font-semibold text-white transition-colors enabled:hover:bg-[#d74a15] enabled:active:bg-[#b64012] disabled:cursor-not-allowed disabled:bg-[#bcb9b3] lg:h-[52px]">
          Add to Cart
        </button>
        <button type="button" onClick={toggleWishlist} disabled={!variant || wishPending} aria-pressed={isSaved}
          aria-label={isSaved ? "Remove from wishlist" : "Add to wishlist"}
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center bg-[#f7f7f7] text-[#595959] hover:text-[#f15a22] aria-pressed:text-[#f15a22] disabled:cursor-default lg:size-[52px]">
          <ProductIcon kind="heart" className="size-6" />
        </button>
      </div>
      {cartError && <p role="alert" className="mt-2 text-[11px] text-[#a04433]">{cartError}</p>}
      {previewNotice && <p role="status" className="mt-2 text-[11px] text-[#575757]">{previewNotice}</p>}
      {wishError && <p role="status" className="mt-2 text-[11px] text-[#a04433]">
        {wishError === "signin"
          ? <><Link href="/account/wishlist" className="underline">Sign in</Link> to save to your wishlist.</>
          : "Could not update your wishlist. Try again."}
      </p>}

      <div className="mt-4 space-y-2 text-sm leading-5 text-[#303030] lg:mt-5 lg:space-y-[11px] lg:text-base">
        {variant && !product.isPriceOnRequest && <p className="flex items-center gap-1.5">
          <ProductIcon kind="chair" className="size-5 shrink-0" /><span>{available ? "Available" : stock ? "Available quantity already in your cart" : variant.stockStatus === "PREORDER" ? "Preorder" : "Out of stock"}</span>
        </p>}
        <p className="flex items-center gap-1.5"><ProductIcon kind="truck" className="size-5 shrink-0" />
          {designPreview ? <span>Delivered to <span className="text-[#ba481b] underline underline-offset-2">Mirpur Dohs, Dhaka</span> Nov 7–17th</span> : <span>Delivery options at checkout</span>}
        </p>
        {designPreview ? <p className="flex items-center gap-1.5">
          <ProductIcon kind="shield" className="size-5 shrink-0" /><span>30 Day <span className="text-[#ba481b] underline underline-offset-2">satisfaction guarantee.</span></span>
        </p> : guarantee && <p className="flex items-center gap-1.5">
          <ProductIcon kind="shield" className="size-5 shrink-0" />{guaranteeHref ? <a href={guaranteeHref} className="text-[#ba481b] underline underline-offset-2">{guarantee}</a> : <span>{guarantee}</span>}
        </p>}
      </div>
      {!!product.pairSources?.length && <ProductCollectionSection pairs={product.pairSources} designPreview={designPreview} />}
  </>;
}
