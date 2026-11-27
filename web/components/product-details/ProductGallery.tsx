"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ProductModelViewer, ProductRoomButton } from "@/components/ar/ArModelViewer";
import { ArPhoneQr } from "@/components/ar/ArPhoneQr";
import { showProductModal } from "@/components/shared/product-modal";
import { catalogImageUrl, type ProductDetailVariant, type ProductMedia } from "@/lib/catalog";
import { ProductIcon } from "./ProductDetailsIcons";

const toolClass = "flex min-w-0 cursor-pointer flex-col items-center justify-center gap-1 bg-[#f5f5f5] px-0.5 text-center text-[11px] leading-3 text-[#303030] enabled:hover:bg-[#ececec] disabled:cursor-default lg:px-3 lg:text-xs lg:leading-[14px]";

function galleryPhotos(media: ProductMedia[] = []) {
  return media.flatMap((entry) => {
    const url = catalogImageUrl(entry.url);
    return url && entry.type?.toLowerCase() !== "video" ? [{ ...entry, url }] : [];
  });
}

export function ProductGallery({
  variant,
  fallbackMedia,
  productName,
  onDimensions,
}: {
  variant?: ProductDetailVariant;
  fallbackMedia?: ProductMedia[];
  productName: string;
  onDimensions?: () => void;
}) {
  const [selectedPhoto, setSelectedPhoto] = useState<string>();
  const [viewingModel, setViewingModel] = useState(false);
  const [roomFallbackOpen, setRoomFallbackOpen] = useState(false);
  const roomDialog = useRef<HTMLDialogElement>(null);
  const variantPhotos = galleryPhotos(variant?.media);
  const photos = variantPhotos.length ? variantPhotos : galleryPhotos(fallbackMedia);
  const primaryPhoto = photos.find((photo) => photo.isPrimary) ?? photos[0];
  const photo = photos.find((entry) => entry.url === selectedPhoto) ?? primaryPhoto;
  const modelUrl = catalogImageUrl(variant?.arAsset?.modelUrl);
  const activeModel = viewingModel ? modelUrl : undefined;
  const usdzUrl = catalogImageUrl(variant?.arAsset?.usdzUrl);
  const placement = variant?.arAsset?.placement;
  const roomPlacement = placement === "floor" || placement === "wall" ? placement : undefined;
  const previewPath = variant && (roomPlacement === "wall" ? `/ar?preview=${encodeURIComponent(variant.id)}` : `/ar/${encodeURIComponent(variant.id)}`);

  function viewPhoto(url: string) {
    setSelectedPhoto(url);
    setViewingModel(false);
  }

  function openRoomFallback() {
    showProductModal(roomDialog.current);
    setRoomFallbackOpen(true);
  }

  return (
    <section aria-label="Product gallery" className="min-w-0">
      <div data-product-photo className={`relative aspect-[876/700] overflow-hidden ${activeModel ? "flex flex-col bg-[#f4f1eb]" : "bg-[#f4f1e9]"}`}>
        {activeModel ? (
          <div className="min-h-0 flex-1">
            <ProductModelViewer src={activeModel} name={productName} allowAR={false} fillContainer />
          </div>
        ) : photo && <img src={photo.url} alt={photo.alt || productName} fetchPriority="high" className="size-full object-cover" />}
        <div aria-label="Gallery views" role="group"
          className={`grid w-[280px] max-w-[calc(100%-1rem)] auto-rows-[48px] grid-cols-4 gap-1 bg-white p-1 md:w-[340px] md:auto-rows-[56px] md:gap-1.5 md:p-1.5 lg:w-[440px] lg:auto-rows-[72px] lg:gap-2 lg:p-2 ${activeModel ? "mx-auto mb-3 shrink-0 lg:mb-5" : "absolute bottom-3 left-1/2 -translate-x-1/2 lg:bottom-5"}`}>
          <button type="button" disabled={!primaryPhoto} onClick={() => { if (primaryPhoto) viewPhoto(primaryPhoto.url); }} aria-label="View main product photo"
            aria-pressed={!activeModel && !!primaryPhoto && photo?.url === primaryPhoto.url}
            className="cursor-pointer overflow-hidden border-2 border-transparent bg-[#f5f5f5] aria-pressed:border-[#f15a22] disabled:cursor-default">
            {primaryPhoto && <img src={primaryPhoto.url} alt="" className="size-full object-cover" />}
          </button>
          <button type="button" disabled={!modelUrl} aria-pressed={!!activeModel} onClick={() => setViewingModel(true)}
            className={`${toolClass} aria-pressed:ring-2 aria-pressed:ring-inset aria-pressed:ring-[#f15a22]`}>
            <ProductIcon kind="orbit" className="size-4 lg:size-5" />360° View
          </button>
          <button type="button" aria-haspopup="dialog" disabled={!onDimensions} onClick={onDimensions} className={toolClass}>
            <ProductIcon kind="dimensions" className="size-4 lg:size-5" />Dimensions
          </button>
          {modelUrl && roomPlacement ? (
            <ProductRoomButton src={modelUrl} iosSrc={usdzUrl} placement={roomPlacement} className={toolClass}
              onUnavailable={openRoomFallback}>
              <ProductIcon kind="room" className="size-4 lg:size-5" /><span>Try In Your<br />Space</span>
            </ProductRoomButton>
          ) : (
            <button type="button" disabled className={toolClass}>
              <ProductIcon kind="room" className="size-4 lg:size-5" /><span>Try In Your<br />Space</span>
            </button>
          )}
        </div>
      </div>
      {photos.length > 1 && <div className="mt-3 flex flex-wrap gap-2" aria-label="More product photos">
        {photos.map((entry, index) => (
          <button key={`${entry.url}-${index}`} type="button" aria-label={`View product photo ${index + 1}`}
            aria-pressed={!activeModel && photo?.url === entry.url} onClick={() => viewPhoto(entry.url)}
            className="size-14 cursor-pointer overflow-hidden border border-[#e7e5e0] aria-pressed:border-[#f15a22] sm:size-16">
            <img src={entry.url} alt="" loading="lazy" className="size-full object-cover" />
          </button>
        ))}
      </div>}
      {modelUrl && roomPlacement && <dialog ref={roomDialog} onClose={() => setRoomFallbackOpen(false)} aria-labelledby="product-room-title"
        onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
        className="product-modal fixed inset-0 m-auto max-h-none w-[min(720px,96%)] max-w-none bg-white text-[#222] shadow-xl backdrop:bg-black/45">
        <div className="flex max-h-[94dvh] flex-col">
          <header className="flex shrink-0 items-center justify-between gap-4 border-b border-[#ececec] px-4 py-3">
            <h2 id="product-room-title" className="text-sm font-semibold">Try In Your Space</h2>
            <form method="dialog"><button autoFocus aria-label="Close room preview" className="size-8 cursor-pointer text-xl">×</button></form>
          </header>
          <div role="region" aria-label="Product model preview" tabIndex={0} className="product-modal-scroll">
            {roomFallbackOpen && (
              <>
                <div className="px-4 py-2 text-sm text-[#555]">
                  <p role="status">Use a compatible phone to place this item in your room.</p>
                  {previewPath && <ArPhoneQr path={previewPath} description="Scan to open this exact product variant on your phone." />}
                  {variant && roomPlacement === "floor" && <Link href={`/room-planner?variant=${encodeURIComponent(variant.id)}`} className="mt-2 inline-block font-semibold underline">Open in room planner</Link>}
                </div>
                <ProductModelViewer src={modelUrl} iosSrc={usdzUrl} name={productName} placement={roomPlacement} allowAR />
              </>
            )}
          </div>
        </div>
      </dialog>}
    </section>
  );
}
