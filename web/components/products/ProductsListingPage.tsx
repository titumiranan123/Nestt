"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { startTransition, useCallback, useEffect, useMemo, useOptimistic, useRef, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { NesttFurnitureHomePageFooter } from "@/components/home-page/NesttFurnitureHomePageFooter";
import { HomePageDesignIcon, HomePageHeartIcon } from "@/components/home-page/nestt-furniture-home-page-icons";
import { recommendedSlots } from "@/components/home-page/home-page-product-cards";
import { ProductBadges } from "@/components/shared/ProductBadges";
import { StorefrontCardSampleHeart, StorefrontProductCard } from "@/components/shared/StorefrontProductCard";
import { showProductModal } from "@/components/shared/product-modal";
import { accountApi, AccountApiError } from "@/lib/account/api";
import { money as catalogMoney } from "@/lib/account/data";
import { defaultVariant, purchaseLimit, variantImage, type CatalogAttribute, type CatalogProduct as Product, type ProductVariant } from "@/lib/catalog";
import { homePageFont } from "@/lib/fonts";
import { ProductCategoryStrip } from "./ProductCategoryStrip";
import { ProductListingFilters, type Selections } from "./ProductListingFilters";
import {
  attributeOptionsFor, collectionOptions, displayCategoryName, filterKeys, imageForProduct,
  inStock, listingCategoryImage, matchesCollection, matchesPrice, priceOf, priceOptions,
  roomTiles, specificationsFor, type FilterKey, type FilterOption, type ListingCategory,
} from "./products-listing-data";

const pageSize = 8;
const designProductOrder = new Map(recommendedSlots.flatMap((slot, index) => slot.slugs.map((slug) => [slug, index] as const)));
const filterAttributes = ["type", "material", "color", "finish"] as const;

function money(amount?: number) {
  return amount !== undefined && Number.isFinite(amount) ? catalogMoney(amount).replace("৳", "৳ ") : "Price unavailable";
}

function uniqueOptions(options: FilterOption[]) {
  return [...new Map(options.map((item) => [item.id, item])).values()];
}

function getListingPage(params: URLSearchParams) {
  const value = params.get("page") ?? "";
  const page = /^\d+$/.test(value) ? Number(value) : 1;
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
}

export function ProductsListingPage({ attributes, arVariantIds }: { attributes: CatalogAttribute[]; arVariantIds: string[] }) {
  const urlParams = useSearchParams();
  const [query, setOptimisticQuery] = useOptimistic(urlParams.toString());
  const params = useMemo(() => new URLSearchParams(query), [query]);
  const designPreview = process.env.NODE_ENV === "development" && params.get("preview") === "figma";
  const [categories, setCategories] = useState<ListingCategory[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(!designPreview);
  const [error, setError] = useState("");
  const limit = getListingPage(params) * pageSize;
  const [quickView, setQuickView] = useState<Product | null>(null);
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [wishlistLoading, setWishlistLoading] = useState(true);
  const [wishPending, setWishPending] = useState<string | null>(null);
  const [wishFeedback, setWishFeedback] = useState<{ message: string; signIn?: boolean } | null>(null);
  const pending = useRef(false);
  const { addItem } = useCart();
  const selected = useMemo(() => Object.fromEntries(filterKeys.map((key) => [
    key, [...new Set(params.getAll(key).filter((value) => value && value !== "all"))],
  ])) as Selections, [params]);
  const availableOnly = params.get("available") === "true";
  const newOnly = params.get("new") === "true";
  const sort = params.get("sort") || "featured";
  const heroProductIds = useMemo(() => new Set(params.getAll("product")), [params]);
  const heroBrand = params.get("brand");
  const searchTerm = (params.get("q") ?? "").trim().toLowerCase();

  const loadCatalog = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError("");
    try {
      const [productResponse, categoryResponse] = await Promise.all([
        fetch("/api/products", { cache: "no-store", signal }),
        fetch("/api/categories", { cache: "no-store", signal }),
      ]);
      if (!productResponse.ok) throw new Error("Could not load the furniture catalog.");
      const [productData, categoryData] = await Promise.all([productResponse.json(), categoryResponse.ok ? categoryResponse.json() : []]);
      if (signal?.aborted) return;
      setProducts(Array.isArray(productData) ? productData : []);
      setCategories(Array.isArray(categoryData) ? categoryData : []);
    } catch (reason) {
      if (!signal?.aborted) setError(reason instanceof Error ? reason.message : "Could not load the furniture catalog.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (designPreview) return;
    const controller = new AbortController();
    void loadCatalog(controller.signal);
    return () => controller.abort();
  }, [designPreview, loadCatalog]);

  useEffect(() => {
    if (designPreview) return;
    let active = true;
    void accountApi.wishlist().then((items) => {
      if (active) setSaved(new Set(items.map((item) => item.variantId)));
    }).catch(() => {}).finally(() => { if (active) setWishlistLoading(false); });
    return () => { active = false; };
  }, [designPreview]);

  async function toggleWish(variantId: string) {
    if (pending.current || wishlistLoading) return;
    pending.current = true;
    setWishPending(variantId);
    setWishFeedback(null);
    const remove = saved.has(variantId);
    try {
      if (remove) await accountApi.removeWish(variantId);
      else await accountApi.saveWish(variantId);
      setSaved((previous) => {
        const next = new Set(previous);
        if (remove) next.delete(variantId);
        else next.add(variantId);
        return next;
      });
    } catch (reason) {
      const signIn = reason instanceof AccountApiError && reason.status === 401;
      setWishFeedback({ message: signIn ? "Sign in to save furniture to your wishlist." : "Couldn’t update your wishlist. Try again.", signIn });
    } finally {
      pending.current = false;
      setWishPending(null);
    }
  }

  const attributeByFilter = useMemo(() => ({
    type: attributes.find((item) => ["product-type", "type"].includes(item.slug) && item.showInFilter !== false),
    material: attributes.find((item) => item.slug === "material" && item.showInFilter !== false),
    color: attributes.find((item) => ["color", "colour"].includes(item.slug) && item.showInFilter !== false),
    finish: attributes.find((item) => item.slug === "finish" && item.showInFilter !== false),
  }), [attributes]);
  const categoryBySlug = useMemo(() => new Map(categories.map((item) => [item.slug, item])), [categories]);

  const facets = useMemo(() => products.map((product) => {
    const category = categoryBySlug.get(product.category?.slug ?? "");
    const options = Object.fromEntries(filterAttributes.map((key) => {
      const attributeOptions = attributeOptionsFor(product, attributeByFilter[key]).map(({ id, name }) => ({ id, label: name }));
      const labels = key === "type" ? ["product type", "type"] : key === "color" ? ["color", "colour"] : [key];
      const specs = specificationsFor(product, labels).map((label) => ({ id: `spec:${label.toLowerCase()}`, label }));
      const fallbackType = key === "type" && !attributeOptions.length && !specs.length && product.category
        ? [{ id: `category:${product.category.slug}`, label: category ? displayCategoryName(category) : product.category.name }]
        : [];
      return [key, [...attributeOptions, ...specs, ...fallbackType]];
    })) as Record<(typeof filterAttributes)[number], FilterOption[]>;
    return { product, options, parentSlug: category?.parent?.slug };
  }), [products, attributeByFilter, categoryBySlug]);

  const filterOptions = useMemo(() => ({
    category: designPreview ? roomTiles.map(({ slug, label }) => ({ id: slug, label })) :
      categories.filter((category) => !category.parent).map((category) => ({ id: category.slug, label: displayCategoryName(category) })),
    type: uniqueOptions(facets.flatMap((item) => item.options.type)),
    material: uniqueOptions(facets.flatMap((item) => item.options.material)),
    color: uniqueOptions(facets.flatMap((item) => item.options.color)),
    finish: uniqueOptions(facets.flatMap((item) => item.options.finish)),
    price: priceOptions,
    collection: collectionOptions,
  }), [categories, designPreview, facets]);

  const visibleProducts = useMemo(() => {
    const found = facets.filter(({ product, options, parentSlug }) => {
      if (heroProductIds.size && !heroProductIds.has(product.id)) return false;
      if (searchTerm && !`${product.name} ${product.category?.name ?? ""}`.toLowerCase().includes(searchTerm)) return false;
      if (heroBrand && product.brand?.slug !== heroBrand) return false;
      const slug = product.category?.slug ?? "";
      if (selected.category.length && !selected.category.includes(slug) && !selected.category.includes(parentSlug ?? "")) return false;
      if (availableOnly && !inStock(product)) return false;
      if (newOnly && !product.isNewArrival) return false;
      if (selected.price.length && !selected.price.some((id) => matchesPrice(product, id))) return false;
      if (selected.collection.length && !selected.collection.some((id) => matchesCollection(product, id))) return false;
      return filterAttributes.every((key) => !selected[key].length || options[key].some(({ id }) => selected[key].includes(id)));
    }).map(({ product }) => product);

    if (sort === "price-low") return found.sort((a, b) => (priceOf(a) ?? Number.MAX_SAFE_INTEGER) - (priceOf(b) ?? Number.MAX_SAFE_INTEGER));
    if (sort === "price-high") return found.sort((a, b) => (priceOf(b) ?? -1) - (priceOf(a) ?? -1));
    if (sort === "name") return found.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "newest") return found.sort((a, b) => Number(!!b.isNewArrival) - Number(!!a.isNewArrival));
    return found.sort((a, b) => Number(!!b.isFeatured) - Number(!!a.isFeatured) ||
      Number(!!b.isBestSeller) - Number(!!a.isBestSeller) ||
      (designProductOrder.get(a.slug) ?? 4) - (designProductOrder.get(b.slug) ?? 4));
  }, [facets, selected, availableOnly, newOnly, sort, heroProductIds, heroBrand, searchTerm]);

  function updateParams(update: (values: URLSearchParams) => void) {
    const url = new URL(window.location.href);
    update(url.searchParams);
    startTransition(() => {
      setOptimisticQuery(url.searchParams.toString());
      window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    });
  }

  function setValues(key: string, values: string[]) {
    updateParams((query) => {
      query.delete("page");
      query.delete(key);
      if (key === "category") query.delete("q");
      values.forEach((value) => query.append(key, value));
    });
  }

  function clearFilters() {
    updateParams((query) => {
      [...filterKeys, "available", "new", "page", "product", "brand", "q"].forEach((key) => query.delete(key));
    });
  }

  const categorySlug = selected.category.length === 1 ? selected.category[0] : undefined;
  const currentCategory = categorySlug ? categoryBySlug.get(categorySlug) : undefined;
  const categoryName = (currentCategory && displayCategoryName(currentCategory)) ?? roomTiles.find((item) => item.slug === categorySlug)?.label;
  const heading = categoryName ?? "Living Room Furniture";
  const tiles = designPreview ? roomTiles : [
    ...roomTiles,
    ...categories.filter((item) => !item.parent && !roomTiles.some((tile) => tile.slug === item.slug))
      .map((item) => ({ slug: item.slug, label: displayCategoryName(item), image: listingCategoryImage(item) })),
  ];
  const sampleCards = [...recommendedSlots, ...recommendedSlots].filter((slot) => !selected.category.length || selected.category.includes(slot.category));

  return (
    <div className={`${homePageFont.className} bg-white text-[#191919] [font-variation-settings:'opsz'_14]`}>
      <main className="mx-auto max-w-[1440px] px-4 pb-[19px] pt-4">
        <nav aria-label="Breadcrumb" className="flex h-5 items-center gap-1 text-xs leading-5 text-[#575757]">
          <Link href="/" className="hover:text-[#c84b1d]">Home</Link>
          <HomePageDesignIcon name="carousel-next" />
          <span className="text-[#191919]">{categoryName ?? "Living Room"}</span>
        </nav>
        <h1 className="mb-4 mt-1 text-center text-[clamp(28px,8.25vw,32px)] font-bold leading-tight text-balance sm:text-[40px] sm:leading-[52px]">{heading}</h1>
        <ProductCategoryStrip tiles={tiles} selected={selected.category} onSelect={(slug) => setValues("category", selected.category.length === 1 && selected.category[0] === slug ? [] : [slug])} />

        <ProductListingFilters options={filterOptions} selected={selected} onChange={setValues} onClear={clearFilters} searchTerm={searchTerm} onClearSearch={() => setValues("q", [])}
          newOnly={newOnly} availableOnly={availableOnly} onNew={(value) => setValues("new", value ? ["true"] : [])}
          onAvailable={(value) => setValues("available", value ? ["true"] : [])} sort={sort}
          onSort={(value) => setValues("sort", value === "featured" ? [] : [value])}
          count={designPreview ? sampleCards.length : visibleProducts.length}
          loading={loading && !designPreview} designPreview={designPreview} />

        {!designPreview && error ? (
          <div role="alert" className="border border-[#ead9d2] bg-[#fffaf8] px-5 py-12 text-center">
            <p className="text-sm font-medium">We couldn’t load the furniture catalog.</p><p className="mt-1 text-xs text-[#727272]">{error}</p>
            <button type="button" onClick={() => void loadCatalog()} className="mt-4 cursor-pointer bg-[#f15a22] px-4 py-2 text-xs font-semibold text-white">Try again</button>
          </div>
        ) : (
          <div id="listing-products" className="grid grid-cols-2 gap-x-3 gap-y-4 md:grid-cols-3 lg:grid-cols-4">
            {designPreview ? sampleCards.map((slot, index) => (
              <StorefrontProductCard key={`${slot.image}-${index}`} title={slot.name} href={`/products?category=${slot.category}`} image={slot.image}
                cropDesignImage has3d hasAr={slot.previewAr} accent={slot.accent} tag={slot.tag}
                rating={slot.previewRating} reviews={slot.previewReviews} price={slot.previewPrice} detail={slot.detail}
                finishes={slot.previewSwatches.map((color) => [color, "Design finish"] as const)}>
                <StorefrontCardSampleHeart />
              </StorefrontProductCard>
            )) : loading ? Array.from({ length: pageSize }, (_, index) => (
              <div key={index} aria-hidden="true" className="animate-pulse border border-[#e5e5ea] p-2.5 sm:p-[13px]">
                <div className="aspect-[4/5] bg-[#f5f5f7]" /><div className="mt-3 h-3 w-3/4 bg-[#f5f5f7]" />
                <div className="mt-3 h-3 w-1/2 bg-[#f5f5f7]" /><div className="mt-3 h-11 border-t border-[#f5f5f7]" />
              </div>
            )) : visibleProducts.slice(0, limit).map((product) => {
              const variant = defaultVariant(product);
              const hasAr = (product.variants ?? []).some((item) => arVariantIds.includes(item.id));
              const isSaved = !!variant && saved.has(variant.id);
              const image = imageForProduct(product, variant);
              const cropDesignImage = recommendedSlots.some((slot) => slot.image === image);
              const finishes = new Map<string, string>();
              for (const option of [...attributeOptionsFor(product, attributeByFilter.color), ...attributeOptionsFor(product, attributeByFilter.finish)]) {
                if (option.value && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(option.value)) finishes.set(option.value, option.name);
              }
              return (
                <StorefrontProductCard key={product.id} title={product.name} href={`/products/${encodeURIComponent(product.slug)}`} image={image}
                  imageAlt={variantImage(variant)?.alt ?? ""} cropDesignImage={cropDesignImage} has3d={hasAr} hasAr={hasAr}
                  tag={!inStock(product) ? "Out of stock" : undefined} isNewArrival={product.isNewArrival} isBestSeller={product.isBestSeller}
                  rating={Number(product.avgRating)}
                  reviews={product.totalReviews ?? 0} price={product.isPriceOnRequest ? "Price on request" : money(priceOf(product))}
                  detail={product.features?.[0] ?? product.category?.name} finishes={[...finishes].slice(0, 2)}>
                  {variant && <button type="button" onClick={() => void toggleWish(variant.id)} disabled={wishlistLoading || wishPending !== null}
                    aria-pressed={isSaved} aria-label={isSaved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
                    className="absolute right-[20px] top-[20px] z-10 grid size-8 place-items-center rounded-full bg-white/90 shadow-md enabled:cursor-pointer aria-pressed:bg-[#ffe6dc] sm:right-[23px] sm:top-[23px]">
                    {isSaved ? <HomePageHeartIcon className="size-4 fill-[#f15a22] text-[#f15a22]" /> : <HomePageDesignIcon name="heart" />}
                  </button>}
                  <button type="button" aria-haspopup="dialog" onClick={() => setQuickView(product)} aria-label={`Quick view ${product.name}`}
                    className="absolute right-[20px] top-[60px] z-10 cursor-pointer bg-white px-2 py-1.5 text-[11px] font-semibold opacity-0 shadow-md group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 sm:right-[23px] sm:top-[63px]">
                    Quick view
                  </button>
                </StorefrontProductCard>
              );
            })}
          </div>
        )}
        {!designPreview && !loading && !error && visibleProducts.length === 0 && (
          <div className="border border-[#e5e5ea] py-16 text-center">
            <h2 className="text-sm font-semibold">No furniture matches these filters.</h2>
            <button type="button" onClick={clearFilters} className="mt-4 cursor-pointer text-xs font-semibold text-[#bd4319] underline underline-offset-4">Clear filters</button>
          </div>
        )}
        {!designPreview && !loading && !error && visibleProducts.length > limit && (
          <div className="py-8 text-center"><button type="button" onClick={() => updateParams((query) => query.set("page", String(getListingPage(query) + 1)))}
            className="cursor-pointer border border-[#e5e5ea] px-5 py-2 text-sm font-semibold hover:bg-[#f5f5f5]">Load more products</button></div>
        )}
      </main>
      <NesttFurnitureHomePageFooter />
      {wishFeedback && (
        <div role="status" className="fixed inset-x-4 bottom-4 z-[90] flex flex-wrap items-center justify-between gap-3 border border-[#e6dfd6] bg-white px-4 py-3 text-sm shadow-lg sm:left-auto sm:right-6 sm:max-w-sm">
          <span>{wishFeedback.message}{wishFeedback.signIn && <Link className="ml-2 font-semibold text-[#a93917] underline" href="/account/wishlist">Sign in</Link>}</span>
          <button type="button" aria-label="Dismiss wishlist message" className="cursor-pointer px-2 text-lg" onClick={() => setWishFeedback(null)}>×</button>
        </div>
      )}
      {quickView && <ProductQuickView key={quickView.id} product={quickView} onClose={() => setQuickView(null)}
        onAdd={(variant) => addItem(variant.id, 1, purchaseLimit(quickView, variant))} />}
    </div>
  );
}

function ProductQuickView({ product, onClose, onAdd }: { product: Product; onClose: () => void; onAdd: (variant: ProductVariant) => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [variantId, setVariantId] = useState(defaultVariant(product)?.id);
  const [error, setError] = useState("");
  const variant = product.variants?.find((item) => item.id === variantId);
  const available = purchaseLimit(product, variant) > 0;
  useEffect(() => {
    showProductModal(dialogRef.current);
  }, []);

  return <dialog ref={dialogRef} aria-label={`Quick view: ${product.name}`} onClose={onClose}
    onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
    className="product-modal fixed inset-0 m-auto max-h-none w-[calc(100%-2rem)] max-w-[760px] border-0 bg-white p-0 shadow-2xl backdrop:bg-black/40">
    <button type="button" autoFocus onClick={() => dialogRef.current?.close()} aria-label="Close quick view"
      className="absolute right-3 top-2 z-10 size-9 cursor-pointer bg-white/90 text-2xl leading-none text-[#555] hover:text-black">×</button>
    <div role="region" aria-label="Product preview content" tabIndex={0}
      className="product-modal-scroll grid max-h-[min(90dvh,calc(100dvh-2rem))] grid-cols-1 md:grid-cols-2">
      <div className="relative aspect-square bg-[#f3f1ed] md:sticky md:top-0 md:aspect-auto md:h-full md:max-h-[90dvh] md:min-h-[min(420px,90dvh)] md:self-start">
        <img src={imageForProduct(product, variant)} alt={product.name} className="absolute inset-0 size-full object-cover" />
      </div>
      <div className="flex min-w-0 flex-col p-5 sm:p-7">
        <p className="text-[9px] font-medium uppercase tracking-[0.16em] text-[#f15a22]">{product.category?.name ?? "Nestt Furniture"}</p>
        <h2 className="mt-2 text-[22px] font-semibold leading-tight tracking-[-0.025em]">{product.name}</h2>
        <ProductBadges product={product} className="mt-2" />
        {product.description && <p className="mt-3 text-[13px] leading-6 text-[#6f6d68]">{product.description}</p>}
        {!!product.variants?.length && <label className="mt-5 grid gap-2 text-xs font-medium">Finish
          <select value={variantId} onChange={(event) => { setVariantId(event.target.value); setError(""); }} className="min-h-10 min-w-0 border border-[#e7e5e0] px-2.5">
            {product.variants.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>}
        <div className="mt-auto pt-7">
          <p className="text-[20px] font-bold">{product.isPriceOnRequest || !variant ? "Price on request" : money(Number(variant.price))}</p>
          <button type="button" onClick={() => {
            if (!variant) return;
            try {
              onAdd(variant);
              dialogRef.current?.close();
            }
            catch (error) { setError(error instanceof Error ? error.message : "Could not add this item to your cart."); }
          }} disabled={!available} className="mt-4 h-11 w-full cursor-pointer bg-[#f15a22] text-[11px] font-semibold text-white hover:bg-[#d94b17] disabled:cursor-not-allowed disabled:bg-[#bcb9b3]">Add to cart</button>
          {error && <p role="alert" className="mt-2 text-xs text-[#a04433]">{error}</p>}
          <Link href={`/products/${product.slug}`} className="mt-3 block text-center text-xs underline hover:text-[#b2421b]">View product details</Link>
        </div>
      </div>
    </div>
  </dialog>;
}
