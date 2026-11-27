"use client";

import { useId, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CatalogPage } from "@/features/catalog-groups/api";
import { useDebounce, useGetData } from "@/features/catalog-groups/hooks";
import { productsApi } from "@/features/products/api";
import type { ProductPairing } from "@/features/products/types";
import { usePermission } from "@/hooks/use-permission";
import { getErrorMessage } from "@/lib/api/errors";
import { fieldClass, TextField } from "./ProductFormFields";

const maxPairings = 50;
const actionClass = "rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-ink hover:bg-brand-soft disabled:opacity-40";

export function ProductPairingsEditor({ productId, active }: { productId: string; active: boolean }) {
  const choiceId = useId();
  const canUpdate = usePermission("products:update");
  const client = useQueryClient();
  const [draft, setDraft] = useState<ProductPairing[] | null>(null);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [saved, setSaved] = useState(false);
  const queryKey = ["admin", "product-pairings", productId] as const;
  const stored = useQuery({
    queryKey,
    queryFn: ({ signal }) => productsApi.pairings(productId, signal),
    enabled: active,
  });
  const pairings = draft ?? stored.data ?? [];
  const keyword = useDebounce(search.trim());
  const query = new URLSearchParams({ limit: "20", search: keyword });
  const choices = useGetData<CatalogPage<ProductPairing["pairedProduct"]>>({
    queryKey: ["catalog-products", query.toString()],
    url: `/admin/catalog-products?${query}`,
    enabled: active && canUpdate && !!stored.data,
  });
  const used = new Set([productId.toLowerCase(), ...pairings.map((pair) => pair.pairedProductId)]);
  const candidates = (choices.data?.items ?? []).filter(({ id }) => !used.has(id));
  const selected = candidates.find(({ id }) => id === selectedId);
  const save = useMutation({
    mutationFn: (pairs: ProductPairing[]) => productsApi.updatePairings(productId,
      pairs.map(({ pairedProductId, isActive }) => ({ pairedProductId, isActive }))),
    onSuccess: (result) => {
      client.setQueryData(queryKey, result);
      setDraft(null);
      setSaved(true);
    },
  });

  function change(next: ProductPairing[]) {
    setDraft(next);
    setSaved(false);
    save.reset();
  }

  function move(from: number, to: number) {
    const next = [...pairings];
    [next[from], next[to]] = [next[to], next[from]];
    change(next);
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-brand/10 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand/10 px-5 py-4">
        <div>
          <h2 className="font-semibold text-ink">Complete the Room</h2>
          <p className="mt-1 text-xs text-muted">Choose products to show together on this product page.</p>
        </div>
        {canUpdate && <button type="button" disabled={!draft || save.isPending} onClick={() => draft && save.mutate(draft)}
          className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-50">
          {save.isPending ? "Saving…" : "Save pairings"}
        </button>}
      </div>
      <div className="space-y-4 p-5">
        {stored.isPending && <p role="status" className="text-sm text-muted">Loading pairings…</p>}
        {stored.isError && <button type="button" className={actionClass} onClick={() => void stored.refetch()}>Retry loading pairings</button>}
        {save.isError && <p role="alert" className="text-sm text-red-700">{getErrorMessage(save.error, "Pairings could not be saved.")}</p>}
        {saved && <p role="status" className="text-sm text-emerald-700">Pairings saved.</p>}
        {stored.data && !pairings.length && <p className="text-sm text-muted">No products are paired yet.</p>}
        <ul className="space-y-2">
          {pairings.map((pair, index) => (
            <li key={pair.pairedProductId} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 px-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">{pair.pairedProduct.name}</p>
                <p className="text-xs capitalize text-muted">{pair.pairedProduct.status}{!canUpdate && (pair.isActive ? " · Visible when available" : " · Hidden")}</p>
              </div>
              {canUpdate && <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-1.5 text-xs text-ink">
                  <input type="checkbox" checked={pair.isActive} disabled={save.isPending}
                    aria-label={`Show ${pair.pairedProduct.name} on storefront`}
                    onChange={(event) => change(pairings.map((item) => item === pair ? { ...item, isActive: event.target.checked } : item))} /> Show
                </label>
                <button type="button" className={actionClass} disabled={index === 0 || save.isPending}
                  onClick={() => move(index, index - 1)} aria-label={`Move ${pair.pairedProduct.name} up`}>Up</button>
                <button type="button" className={actionClass} disabled={index === pairings.length - 1 || save.isPending}
                  onClick={() => move(index, index + 1)} aria-label={`Move ${pair.pairedProduct.name} down`}>Down</button>
                <button type="button" className={actionClass} disabled={save.isPending}
                  onClick={() => change(pairings.filter((item) => item !== pair))} aria-label={`Remove ${pair.pairedProduct.name}`}>Remove</button>
              </div>}
            </li>
          ))}
        </ul>
        {canUpdate && stored.data && (
          <div className="grid items-end gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <TextField label="Search catalog" value={search} onChange={(value) => { setSelectedId(""); setSearch(value); }} placeholder="Product name or SKU" />
            <div>
              <label htmlFor={choiceId} className="mb-1.5 block text-xs font-semibold text-gray-700">Product to pair</label>
              <select id={choiceId} className={fieldClass} value={selected?.id ?? ""} disabled={save.isPending}
                onChange={(event) => setSelectedId(event.target.value)}>
                <option value="">{choices.isPending ? "Searching…" : "Select a product"}</option>
                {candidates.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </select>
            </div>
            <button type="button" className={`${actionClass} h-10`} disabled={!selected || pairings.length >= maxPairings || save.isPending} onClick={() => {
              if (!selected) return;
              change([...pairings, { pairedProduct: selected, pairedProductId: selected.id, displayOrder: pairings.length, isActive: true }]);
              setSelectedId("");
            }}>Add pairing</button>
            {choices.isError && <button type="button" className={actionClass} onClick={() => void choices.refetch()}>Retry catalog search</button>}
          </div>
        )}
      </div>
    </section>
  );
}
