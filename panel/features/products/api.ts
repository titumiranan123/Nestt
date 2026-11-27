import { apiClient } from "@/lib/api/client";
import type { Product, ProductBrand, ProductInput, ProductPairing, ProductPairingInput, ProductVariant, ProductVariantInput } from "./types";

export const modelMaxSize = 20 * 1024 * 1024;
export type PendingModelUpload = { id: string; file: File };
export type ProductModelFiles = { glb?: PendingModelUpload; usdz?: PendingModelUpload };

export const productsApi = {
  list: (signal?: AbortSignal) => apiClient<Product[]>("/admin/products", { signal }),
  get: (id: string, signal?: AbortSignal) => apiClient<Product>(`/admin/products/${id}`, { signal }),
  create: (input: ProductInput) => apiClient<Product>("/admin/products", { method: "POST", body: JSON.stringify(input), headers: { "content-type": "application/json" } }),
  update: (id: string, input: Partial<ProductInput>) => apiClient<Product>(`/admin/products/${id}`, { method: "PUT", body: JSON.stringify(input), headers: { "content-type": "application/json" } }),
  remove: (id: string) => apiClient<{ id: string; deleted: boolean }>(`/admin/products/${id}`, { method: "DELETE" }),
  brands: (signal?: AbortSignal) => apiClient<ProductBrand[]>("/admin/brands", { signal }),
  pairings: (id: string, signal?: AbortSignal) => apiClient<ProductPairing[]>(`/admin/products/${id}/pairings`, { signal }),
  updatePairings: (id: string, pairings: ProductPairingInput[]) => apiClient<ProductPairing[]>(`/admin/products/${id}/pairings`, {
    method: "PUT", body: JSON.stringify({ pairings }), headers: { "content-type": "application/json" },
  }),
  createVariant: (productId: string, input: ProductVariantInput) => apiClient<ProductVariant>(`/admin/products/${productId}/variants`, { method: "POST", body: JSON.stringify(input), headers: { "content-type": "application/json" } }),
  updateVariant: (productId: string, variantId: string, input: Partial<ProductVariantInput>) => apiClient<ProductVariant>(`/admin/products/${productId}/variants/${variantId}`, { method: "PUT", body: JSON.stringify(input), headers: { "content-type": "application/json" } }),
  removeVariant: (productId: string, variantId: string) => apiClient<{ id: string; deleted: boolean }>(`/admin/products/${productId}/variants/${variantId}`, { method: "DELETE" }),
  uploadModel({ id, file }: PendingModelUpload, editingVariant: boolean) {
    const body = new FormData();
    body.set("file", file);
    return apiClient<{ id: string; path: string }>(`/admin/products/model-uploads/${id}`, {
      method: editingVariant ? "PUT" : "POST",
      body,
    });
  },
};
