"use client";

import { useEffect, useRef, useState } from "react";
import { showProductModal } from "@/components/shared/product-modal";
import type { ProductDetail, ProductSpecification } from "@/lib/catalog";
import { CareAndAssembly, ProductSpecifications } from "./ProductInfoContent";

export type ProductInfoSection = "Description" | "Features" | "Specifications" | "Care & Assembly";

export function ProductInfoDrawer({
  activeInfo,
  description,
  features,
  specification,
  product,
  onClose,
}: {
  activeInfo: ProductInfoSection | null;
  description?: string | null;
  features: string[];
  specification: ProductSpecification;
  product: ProductDetail;
  onClose: () => void;
}) {
  const [isClosing, setIsClosing] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (activeInfo) showProductModal(dialog);
    else if (dialog.open) dialog.close();
  }, [activeInfo]);

  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);

  function requestClose() {
    if (!activeInfo || isClosing) return;

    setIsClosing(true);
    const delay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 320;
    closeTimer.current = setTimeout(() => {
      setIsClosing(false);
      closeTimer.current = null;
      onClose();
    }, delay);
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="product-info-title"
      data-closing={isClosing || undefined}
      onClose={onClose}
      onCancel={(event) => { event.preventDefault(); requestClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) requestClose(); }}
      className="product-modal product-info-dialog fixed inset-0 m-0 h-full max-h-none w-full max-w-none border-0 bg-transparent p-0 text-[#222] backdrop:bg-black/40"
    >
      <aside className={`product-info-drawer ml-auto flex h-full w-[min(560px,92%)] flex-col bg-white shadow-2xl ${isClosing ? "product-info-drawer--closing" : ""}`}>
        <header className="flex min-h-[64px] shrink-0 items-center justify-between border-b border-[#e9e9e9] px-6">
          <h2 id="product-info-title" className="text-[18px] font-semibold">{activeInfo}</h2>
          <button
            type="button"
            autoFocus
            onClick={requestClose}
            aria-label="Close product information"
            className="flex size-9 cursor-pointer items-center justify-center text-[26px] leading-none text-[#555] hover:bg-[#f5f5f5]"
          >
            ×
          </button>
        </header>
        <div role="region" aria-labelledby="product-info-title" tabIndex={0}
          className="product-modal-scroll px-6 py-6 text-[18px] leading-7 text-[#5f5f5f]">
          {activeInfo === "Description" && <p className="whitespace-pre-line">{description}</p>}
          {activeInfo === "Features" && <ul className="list-disc space-y-2 pl-5">
            {features.map((feature) => <li key={feature}>{feature}</li>)}
          </ul>}
          {activeInfo === "Specifications" && <ProductSpecifications specification={specification} />}
          {activeInfo === "Care & Assembly" && <CareAndAssembly product={product} />}
        </div>
      </aside>
    </dialog>
  );
}

