"use client";

import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { dashboardKeys } from "@/features/dashboard/keys";
import { inventoryKeys } from "@/features/inventory/keys";
import { getErrorMessage } from "@/lib/api/errors";
import { productsApi, type ProductModelFiles } from "./api";
import { productKeys } from "./keys";
import type { ProductInput, ProductVariantInput } from "./types";

export const productQueries = {
  list: queryOptions({ queryKey: productKeys.all, queryFn: ({ signal }) => productsApi.list(signal) }),
  detail: (id: string) => queryOptions({ queryKey: productKeys.detail(id), queryFn: ({ signal }) => productsApi.get(id, signal) }),
  brands: queryOptions({ queryKey: productKeys.brands, queryFn: ({ signal }) => productsApi.brands(signal) }),
};

type SaveProduct = {
  id?: string;
  input: ProductInput;
  variants: Array<{ id?: string; input: ProductVariantInput; modelFiles?: ProductModelFiles }>;
  removedVariantIds: string[];
};

async function saveProduct({ id, input, variants, removedVariantIds }: SaveProduct) {
  const readyVariants: SaveProduct["variants"] = [];
  for (const variant of variants) {
    const { input: variantInput, modelFiles } = variant;
    let arAsset = variantInput.arAsset;
    if (arAsset && modelFiles) {
      try {
        const glb = modelFiles.glb && await productsApi.uploadModel(modelFiles.glb, Boolean(variant.id));
        const usdz = modelFiles.usdz && await productsApi.uploadModel(modelFiles.usdz, Boolean(variant.id));
        arAsset = { ...arAsset, modelUrl: glb?.path ?? arAsset.modelUrl, usdzUrl: usdz?.path ?? arAsset.usdzUrl };
      } catch (error) {
        throw new Error(`${variantInput.name || variantInput.sku}: ${getErrorMessage(error, "The 3D model could not be uploaded.")}`);
      }
    }
    readyVariants.push({ id: variant.id, input: { ...variantInput, arAsset } });
  }

  if (!id) {
    return productsApi.create({ ...input, variants: readyVariants.length ? readyVariants.map((variant) => variant.input) : undefined });
  }

  const product = await productsApi.update(id, input);
  const results = await Promise.allSettled([
    ...removedVariantIds.map((variantId) => productsApi.removeVariant(id, variantId)),
    ...readyVariants.map((variant) => variant.id
      ? productsApi.updateVariant(id, variant.id, variant.input)
      : productsApi.createVariant(id, variant.input)),
  ]);
  const failure = results.find((result) => result.status === "rejected");
  if (failure) throw failure.reason;
  return product;
}

export function useProductActions() {
  const client = useQueryClient();
  const refresh = () => Promise.all([
    client.invalidateQueries({ queryKey: productKeys.all }),
    client.invalidateQueries({ queryKey: inventoryKeys.all }),
    client.invalidateQueries({ queryKey: dashboardKeys.overview }),
    client.invalidateQueries({ queryKey: dashboardKeys.inventoryAlerts }),
  ]);
  const save = useMutation({ mutationFn: saveProduct, onSuccess: refresh, meta: { successMessage: "Product saved." } });
  const remove = useMutation({ mutationFn: productsApi.remove, onSuccess: refresh, meta: { successMessage: "Product deleted." } });
  return { save, remove };
}
