"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { ProductBadges } from "@/components/shared/ProductBadges";
import { AccountApiError, accountApi } from "@/lib/account/api";
import { money } from "@/lib/account/data";
import { catalogImageUrl, purchaseLimit, type ProductDetail, type ProductDetailVariant } from "@/lib/catalog";
import { trackRecommendationEvent } from "@/lib/recommendation-events";
import { ProductCollectionSection } from "./ProductCollectionSection";
import { PlusIcon, ProductIcon } from "./ProductDetailsIcons";
import type { ProductInfoSection } from "./ProductInfoDrawer";
import { ProductOptions } from "./ProductOptions";
import { previewPrices } from "./product-details-data";

const infoTrigger = "flex min-h-12 w-full cursor-pointer items-center justify-between text-left text-sm font-semibold hover:text-[#b2421b] lg:min-h-[57px] lg:text-base";

export function ProductPurchasePanel({
  product, variant, onVariantChange, description, information, onInfo, designPreview, recommendationTracking,
}: {
  product: ProductDetail;
  variant?: ProductDetailVariant;
  onVariantChange: (id: string) => void;
  description?: string | null;
  information: ProductInfoSection[];
  onInfo: (section: ProductInfoSection) => void;
  designPreview: boolean;
  recommendationTracking: boolean;
}) {
  const { items, addItem } = useCart();
  const [requestedQuantity, setQuantity] = useState(1);
  const [cartError, setCartError] = useState("");
  const [previewNotice, setPreviewNotice] = useState("");
  const [saved, setSaved] = useState<Set<string>>(() => new Set());
  const [wishError, setWishError] = useState<"signin" | "retry">();
  const [wishPending, setWishPending] = useState(!designPreview);
  const saving = useRef(false);
  const rating = Number(product.avgRating);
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
      setPreviewNotice(`Design preview · ${quantity} ${quantity === 1 ? "item" : "items"} selected.`);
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

  return (
    <section aria-label="Product details" className="min-w-0 md:pt-3 lg:pl-[clamp(20px,2.78vw,40px)] lg:pt-6">
      <nav aria-label="Breadcrumb" className="mb-2 flex flex-wrap items-center gap-1.5 text-xs leading-[18px] text-[#777]">
        <Link href="/" className="hover:underline">Home</Link><span aria-hidden="true">›</span>
        <Link href="/products" className="hover:underline">{designPreview ? "Living" : "Furniture"}</Link>
        {product.category && <><span aria-hidden="true">›</span>
          <Link href={`/products?category=${encodeURIComponent(product.category.slug)}`} className="hover:underline">{product.category.name}</Link>
        </>}
      </nav>
      <h1 className="text-[26px] font-medium leading-[1.2] tracking-[-0.02em] [overflow-wrap:anywhere] min-[360px]:text-[28px] lg:text-[36px] lg:leading-[43px]">{product.name}</h1>
      <ProductBadges product={product} className="mt-2" />
      {description && <p className="mt-1 line-clamp-2 text-sm leading-5 text-[#555] lg:mt-0.5 lg:text-xs lg:leading-[18px]">{description}</p>}
      {rating > 0 && !!product.totalReviews && <div className="mt-1 flex items-center gap-1 text-sm leading-6">
        <span aria-hidden="true" className="text-[22px] leading-none text-[#f79900]">★</span>
        <strong className="font-semibold">{rating.toFixed(1)}</strong>
        <span className="text-[#717171]">({product.totalReviews} reviews)</span>
      </div>}

      <div className="mt-5 lg:mt-[22px]">
        {variant && product.variants?.length && <ProductOptions variants={product.variants} selected={variant} onChange={(id) => {
          onVariantChange(id);
          setQuantity(1);
          setCartError("");
          setWishError(undefined);
        }} />}
        {information.map((section) => (
          <button key={section} type="button" aria-haspopup="dialog" onClick={() => onInfo(section)}
            className={`${infoTrigger} border-b border-[#e5e5ea]`}>
            {section}<PlusIcon className="size-5 text-[#505050]" />
          </button>
        ))}
        <CareAndAssembly product={product} />
      </div>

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
              className="h-full w-10 text-lg text-[#666] enabled:hover:bg-[#ececec] disabled:cursor-default disabled:text-[#939393]">−</button>
            <span aria-live="polite" className="grid h-full min-w-9 place-items-center border border-[#e5e5ea] bg-white text-sm lg:min-w-10 lg:text-base">{String(quantity).padStart(2, "0")}</span>
            <button type="button" aria-label="Increase quantity" disabled={quantity >= available} onClick={() => setQuantity(quantity + 1)}
              className="h-full w-10 text-lg text-[#666] enabled:hover:bg-[#ececec] disabled:cursor-default disabled:text-[#939393]">+</button>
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
    </section>
  );
}

function CareAndAssembly({ product }: { product: ProductDetail }) {
  const { careItems, assemblyRequired, assemblyDuration, assemblyPdfUrl } = product;
  const guide = catalogImageUrl(assemblyPdfUrl);
  const duration = assemblyDuration ?? 0;
  const hasAssembly = typeof assemblyRequired === "boolean" || duration > 0 || !!guide;
  if (!careItems?.length && !hasAssembly) return null;

  return (
    <details className="group border-b border-[#e5e5ea]">
      <summary className={`${infoTrigger} list-none [&::-webkit-details-marker]:hidden`}>
        Care &amp; Assembly
        <svg aria-hidden="true" className="size-5 shrink-0 text-[#505050]" viewBox="0 0 20 20"
          fill="none" stroke="currentColor" strokeWidth="1.25">
          <path d="M3.5 10h13" />
          <path d="M10 3.5v13" className="group-open:hidden" />
        </svg>
      </summary>
      <div className="space-y-5 pb-4 text-sm leading-6 text-[#5f5f5f] wrap-anywhere">
        {!!careItems?.length && <section>
          <h2 className="mb-2 font-semibold text-[#333]">Care &amp; maintenance</h2>
          <ul className="space-y-3">
            {careItems.map((item) => <li key={item.id}>
              <h3 className="font-semibold text-[#333]">{item.title}</h3>
              {item.description && <p className="whitespace-pre-line">{item.description}</p>}
            </li>)}
          </ul>
        </section>}
        {hasAssembly && <section className="space-y-2">
          <h2 className="font-semibold text-[#333]">Assembly</h2>
          {typeof assemblyRequired === "boolean" && <p>{assemblyRequired ? "Assembly required." : "Arrives assembled."}</p>}
          {duration > 0 && <p>Estimated setup time {duration} minutes.</p>}
          {guide && <a href={guide} target="_blank" rel="noreferrer"
            className="inline-flex min-h-11 items-center font-semibold text-[#ba481b] underline underline-offset-2 hover:text-[#843213]">
            Open setup guide (PDF)
          </a>}
        </section>}
      </div>
    </details>
  );
}
