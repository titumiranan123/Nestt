"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { defaultVariant, type ProductDetail } from "@/lib/catalog";

export function useProductVariant(product: ProductDetail) {
  const variantId = useSearchParams().get("variant");
  const pathname = usePathname();
  const slug = decodeURIComponent(pathname.split("/").pop() || "");
  const variant = product.variants?.find((item) => item.id === variantId || item.slug === variantId)
    ?? product.variants?.find((item) => item.slug === slug) ?? defaultVariant(product);

  function selectVariant(id: string) {
    const url = new URL(window.location.href);
    const selected = product.variants?.find((item) => item.id === id);
    if (!selected) return;
    if (selected.slug && pathname.startsWith("/products/")) {
      url.pathname = `/products/${encodeURIComponent(selected.slug)}`;
      url.searchParams.delete("variant");
    } else {
      url.searchParams.set("variant", selected.slug ?? id);
    }
    window.history.pushState(null, "", url);
  }

  return { variant, selectVariant };
}
