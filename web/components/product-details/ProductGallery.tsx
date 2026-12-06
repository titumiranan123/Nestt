"use client";

import { useRef, useState } from "react";
import { ProductModelViewer, ProductRoomButton, type ArFailure } from "@/components/ar/ArModelViewer";
import { ArPhoneQr } from "@/components/ar/ArPhoneQr";
import { showProductModal } from "@/components/shared/product-modal";
import { catalogImageUrl, type ProductDetailVariant, type ProductMedia } from "@/lib/catalog";
import { ProductIcon } from "./ProductDetailsIcons";
import { RoomPhotoPreview } from "./RoomPhotoPreview";
import { ArrowLeft, ArrowUpRight, Box, Camera, ImagePlus, X } from "lucide-react";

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
  const [roomFailure, setRoomFailure] = useState<ArFailure | "missing">("unsupported");
  const [roomView, setRoomView] = useState<"choose" | "photo" | "error">("choose");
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
  const hasRoomAr = !!modelUrl && !!roomPlacement;
  const galleryViewCount = 2 + Number(!!modelUrl) + Number(hasRoomAr);

  function viewPhoto(url: string) {
    setSelectedPhoto(url);
    setViewingModel(false);
  }

  function openRoomFallback(reason: ArFailure) {
    setRoomFailure(reason);
    setRoomView("error");
    if (!roomDialog.current?.open) showProductModal(roomDialog.current);
  }

  return (
    <section aria-label="Product gallery" className="min-w-0">
      <div data-product-photo className={`relative aspect-[876/700] overflow-hidden rounded-[4px] ${activeModel ? "flex flex-col bg-[#f4f1eb]" : "bg-[#f4f1e9]"}`}>
        {activeModel ? (
          <div className="min-h-0 flex-1">
            <ProductModelViewer src={activeModel} name={productName} allowAR={false} fillContainer />
          </div>
        ) : photo && <img src={photo.url} alt={photo.alt || productName} fetchPriority="high" className="size-full object-cover" />}
        <div aria-label="Gallery views" role="group"
          style={{ gridTemplateColumns: `repeat(${galleryViewCount}, minmax(0, 1fr))` }}
          className={`grid max-w-[calc(100%-1rem)] auto-rows-[48px] gap-1 bg-white p-1 md:auto-rows-[56px] md:gap-1.5 md:p-1.5 lg:auto-rows-[72px] lg:gap-2 lg:p-2 ${galleryViewCount === 2 ? "w-[140px] md:w-[170px] lg:w-[220px]" : galleryViewCount === 3 ? "w-[210px] md:w-[255px] lg:w-[330px]" : "w-[280px] md:w-[340px] lg:w-[440px]"} ${activeModel ? "mx-auto mb-3 shrink-0 lg:mb-5" : "absolute bottom-3 left-1/2 -translate-x-1/2 lg:bottom-5"}`}>
          <button type="button" disabled={!primaryPhoto} onClick={() => { if (primaryPhoto) viewPhoto(primaryPhoto.url); }} aria-label="View main product photo"
            aria-pressed={!activeModel && !!primaryPhoto && photo?.url === primaryPhoto.url}
            className="cursor-pointer overflow-hidden border-2 border-transparent bg-[#f5f5f5] aria-pressed:border-[#f15a22] disabled:cursor-default">
            {primaryPhoto && <img src={primaryPhoto.url} alt="" className="size-full object-cover" />}
          </button>
          {modelUrl && <button type="button" aria-pressed={!!activeModel} onClick={() => setViewingModel(true)}
            className={`${toolClass} aria-pressed:ring-2 aria-pressed:ring-inset aria-pressed:ring-[#f15a22]`}>
            <ProductIcon kind="orbit" className="size-4 lg:size-5" />360° View
          </button>}
          <button type="button" aria-haspopup="dialog" disabled={!onDimensions} onClick={onDimensions} className={toolClass}>
            <ProductIcon kind="dimensions" className="size-4 lg:size-5" />Dimensions
          </button>
            {hasRoomAr && <button type="button" onClick={() => { setRoomView("choose"); showProductModal(roomDialog.current); }} className={toolClass} aria-haspopup="dialog">
              <ProductIcon kind="room" className="size-4 lg:size-5" /><span>Try In Your<br />Space</span>
            </button>}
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
      <dialog ref={roomDialog} aria-labelledby="product-room-title"
        onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
        className="product-modal fixed inset-0 m-auto max-h-none w-[min(1000px,calc(100%-24px))] max-w-none border-0 bg-[#faf9f6] p-0 text-[#26251f] shadow-2xl backdrop:bg-[#171712]/65">
        <div className="flex max-h-[calc(100dvh-24px)] flex-col">
          <header className="flex shrink-0 items-center justify-between gap-4 border-b border-[#e9e6df] bg-[#faf9f6] px-5 py-4 sm:px-8">
            <div><span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e95b28]">Nestt / Room preview</span><h2 id="product-room-title" className="mt-1 text-[15px] font-semibold">Try it in your space</h2></div>
            <form method="dialog"><button autoFocus aria-label="Close room preview" className="grid size-10 cursor-pointer place-items-center rounded-full border border-[#e6e2da] transition hover:bg-[#eeeae2]"><X size={18} /></button></form>
          </header>
          <div className="min-h-0 overflow-y-auto">
            {!modelUrl ? <div className="px-6 py-12 text-center"><Box className="mx-auto mb-4 text-[#b4aa9c]" size={34} /><p role="status" className="font-semibold">A 3D preview is not available yet.</p><p className="mt-2 text-sm text-[#77736b]">Please explore the product photos in the meantime.</p></div> : roomView === "photo" ? <div className="p-5 sm:p-8">
              <button type="button" className="mb-5 inline-flex items-center gap-2 text-xs font-semibold text-[#77736b] transition hover:text-[#e95b28]" onClick={() => setRoomView("choose")}><ArrowLeft size={15} /> All preview options</button>
              <RoomPhotoPreview modelUrl={modelUrl} name={productName} productImage={photo?.url} />
            </div> : <div className="grid md:grid-cols-[0.9fr_1.1fr]">
              <div className="relative hidden min-h-[440px] overflow-hidden bg-[#eae5dd] md:block">
                {photo && <img src={photo.url} alt="" className="absolute inset-0 size-full object-cover" />}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-8 pb-8 pt-24 text-white"><p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/75">Your selected piece</p><p className="mt-2 text-xl font-medium">{productName}</p></div>
              </div>
              <div className="px-6 py-8 sm:px-10 sm:py-10">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e95b28]">Make room for inspiration</p>
                <h3 className="mt-3 font-serif text-[30px] leading-[1.1] text-[#26251f] sm:text-[38px]">See it at home.</h3>
                <p className="mt-4 max-w-sm text-sm leading-6 text-[#77736b]">Picture your new piece in the place it belongs. Choose how you’d like to preview it.</p>
                {roomView === "error" && <p role="status" className="mt-5 rounded bg-[#fff1e9] p-3 text-xs leading-5 text-[#9e481e]">{roomFailure === "unsupported" ? "Live AR is not supported on this device. You can still use a photo." : "Live AR could not start. You can try again or use a photo."}</p>}
                <div className="mt-7 space-y-3">
                  <button type="button" onClick={() => setRoomView("photo")} className="group flex w-full items-center gap-4 border border-[#dfdbd2] bg-white p-4 text-left transition hover:border-[#e95b28] hover:shadow-sm"><span className="grid size-11 shrink-0 place-items-center bg-[#f7eee7] text-[#df5c28]"><ImagePlus size={20} /></span><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Use a room photo</span><span className="mt-1 block text-xs leading-5 text-[#8b877f]">Upload or take a photo to style your space.</span></span><ArrowUpRight size={18} className="shrink-0 text-[#a5a097] group-hover:text-[#e95b28]" /></button>
                  {roomPlacement && <ProductRoomButton src={modelUrl} iosSrc={usdzUrl} placement={roomPlacement} className="group flex w-full items-center gap-4 border border-[#dfdbd2] bg-white p-4 text-left transition hover:border-[#e95b28] hover:shadow-sm disabled:opacity-50" onUnavailable={openRoomFallback}><span className="grid size-11 shrink-0 place-items-center bg-[#f1f0eb] text-[#615d55]"><Camera size={20} /></span><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">View in live AR</span><span className="mt-1 block text-xs leading-5 text-[#8b877f]">See it through your camera on a supported phone.</span></span><ArrowUpRight size={18} className="shrink-0 text-[#a5a097] group-hover:text-[#e95b28]" /></ProductRoomButton>}
                </div>
                {roomView === "error" && roomFailure === "unsupported" && variant && roomPlacement && <ArPhoneQr path={`/ar/${encodeURIComponent(variant.id)}`} description="Scan with your phone to open this product in AR." />}
              </div>
            </div>}
          </div>
        </div>
      </dialog>
    </section>
  );
}
