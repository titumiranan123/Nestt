import "server-only";
import { cache } from "react";
import type { CatalogAttribute, CatalogProduct, ProductVariant } from "./catalog";
import type { ArCatalogRow } from "./ar-assets";
import { renderClientHeaders } from "./backend-context";

async function loadCatalogList<T>(pathname: string, timeout = 4_000): Promise<T[] | null> {
  const backend = process.env.BACKEND_API_URL?.replace(/\/+$/, "");
  if (!backend) return null;

  try {
    const response = await fetch(`${backend}${pathname}`, {
      cache: "no-store",
      headers: await renderClientHeaders(),
      signal: AbortSignal.timeout(timeout),
    });
    if (!response.ok) return null;
    const data: unknown = await response.json();
    return Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}

export const loadPublicProducts = cache((timeout?: number) => loadCatalogList<CatalogProduct>("/products", timeout));
export type PublicPopularPick = Omit<CatalogProduct, "variants"> & {
  source: "sales" | "featured" | "catalog";
  variants: [ProductVariant & { arAsset?: { isPublished: boolean } | null }];
};

export const loadPublicPopularPicks = cache(async () => {
  const products = await loadCatalogList<PublicPopularPick>("/products/collections/recommended");
  return products?.filter((product) => {
    if (!product || (product.source !== "sales" && product.source !== "featured" && product.source !== "catalog") ||
      typeof product.id !== "string" || typeof product.name !== "string" || typeof product.slug !== "string" ||
      !Array.isArray(product.variants) || product.variants.length !== 1) return false;
    const [variant] = product.variants;
    return !!variant && typeof variant.id === "string" && typeof variant.name === "string" &&
      (typeof variant.price === "string" || typeof variant.price === "number") &&
      Number.isFinite(Number(variant.price)) && Number(variant.price) > 0 &&
      (variant.media === undefined || (Array.isArray(variant.media) &&
        variant.media.every((image) => image && typeof image.url === "string" &&
          (image.type === undefined || typeof image.type === "string"))));
  }) ?? [];
});

export const loadPublicAttributes = cache(() => loadCatalogList<CatalogAttribute>("/attributes"));

export const loadPublicArCatalog = cache(() =>
  loadCatalogList<ArCatalogRow>("/ar/catalog"),
);
