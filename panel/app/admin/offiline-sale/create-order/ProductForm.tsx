import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Minus, PackageSearch, Plus, Search, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { offlineOrderQueries } from "@/features/orders/hooks";
import type { PosProduct } from "@/features/orders/types";
import { getErrorMessage } from "@/lib/api/errors";
import { posMoney } from "../pos-ui";
import type { PosCartItem } from "./types";

export default function ProductForm({
  cart,
  onAdd,
  onQuantityChange,
  onRemove,
}: {
  cart: PosCartItem[];
  onAdd: (product: PosProduct) => void;
  onQuantityChange: (variantId: string, quantity: number) => void;
  onRemove: (variantId: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const latestSearch = useRef("");
  const queryClient = useQueryClient();
  const normalized = search.trim().toLowerCase();
  const catalog = useQuery({
    ...offlineOrderQueries.products(term),
    enabled: term.length >= 2 && term === normalized,
  });
  const results = catalog.data ?? [];

  useEffect(() => {
    const timer = window.setTimeout(() => setTerm(normalized), 250);
    return () => window.clearTimeout(timer);
  }, [normalized]);

  function canAdd(product: PosProduct) {
    const item = cart.find(({ variantId }) => variantId === product.variantId);
    return (item?.quantity ?? 0) < Math.min(99, product.stock) && (!!item || cart.length < 50);
  }

  async function addFromSearch() {
    if (normalized.length < 2) return;
    setTerm(normalized);
    const matches = await queryClient.fetchQuery(offlineOrderQueries.products(normalized)).catch(() => null);
    if (!matches || latestSearch.current !== normalized) return;
    const exact = matches.find(({ barcode, sku }) => barcode?.toLowerCase() === normalized || sku.toLowerCase() === normalized);
    const product = exact ?? (matches.length === 1 ? matches[0] : undefined);
    if (product && canAdd(product)) onAdd(product);
  }

  return (
    <section className="flex w-full min-w-0 flex-col overflow-hidden rounded-md border border-[#f2ddd8] bg-white xl:min-h-170">
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="m-0 text-lg font-bold text-slate-900">Product information</h2>
          <p className="mt-1 text-sm leading-6 text-slate-500">Search SKU or product name, add items, then confirm payment.</p>
        </div>
        <div className="rounded-full bg-[#fff0ee] px-3 py-1 text-xs font-bold whitespace-nowrap text-[#ff625c]">
          {cart.length} items
        </div>
      </div>
      <div className="p-5">
        <label htmlFor="pos-product-search" className="mb-2 block text-sm font-semibold text-slate-800">Scan barcode or product code</label>
        <div className="relative">
          <input
            id="pos-product-search"
            type="search"
            placeholder="Type at least 2 characters"
            maxLength={100}
            className="w-full rounded-md border border-slate-300 bg-white px-4 py-3 pr-10 text-sm outline-none transition focus:border-[#ff625c] focus:shadow-[0_0_0_4px_rgba(255,98,92,0.12)]"
            value={search}
            onChange={(event) => {
              latestSearch.current = event.target.value.trim().toLowerCase();
              setSearch(event.target.value);
            }}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              void addFromSearch();
            }}
          />
          <Search size={18} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-slate-400" />
        </div>
        {normalized.length >= 2 && (
          <div className="mt-2 rounded-md border border-slate-200 bg-white">
            {term !== normalized || catalog.isPending ? (
              <p role="status" className="p-4 text-sm text-slate-500">Searching products...</p>
            ) : catalog.error ? (
              <p role="alert" className="p-4 text-sm text-red-700">{getErrorMessage(catalog.error)}</p>
            ) : results.length ? (
              <div className="max-h-72 overflow-y-auto">
                {results.map((product) => (
                  <button
                    key={product.variantId}
                    type="button"
                    disabled={!canAdd(product)}
                    onClick={() => onAdd(product)}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 border-b border-slate-100 px-4 py-3 text-left last:border-0 hover:bg-secondary/5 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <div className="min-w-0 wrap-anywhere">
                      <p className="font-semibold text-slate-900">{product.name}</p>
                      <p className="text-xs text-slate-500">{product.sku || "No SKU"} | {product.category ?? "Uncategorized"}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-bold text-[#ff625c]">{posMoney(product.unitPrice)}</p>
                      <p className="text-xs text-slate-500">Stock {product.stock}</p>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <p className="p-4 text-sm text-slate-500">No matching products found.</p>
            )}
          </div>
        )}
      </div>
      <div className="grow overflow-x-auto px-5 pb-5">
        <table className={`w-full border-collapse ${cart.length ? "min-w-75 sm:min-w-110" : ""}`}>
          <thead>
            <tr className="border-b border-slate-200 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
              <th scope="col" className="px-2 py-3">Product</th>
              <th scope="col" className="w-16 px-2 py-3 text-right sm:w-32">Price</th>
              <th scope="col" className="w-24 px-2 py-3 text-right sm:w-40">Line total</th>
            </tr>
          </thead>
          <tbody>
            {cart.map((item) => {
              const max = Math.min(99, item.stock);
              return (
                <tr key={item.variantId} className="border-b border-slate-100">
                  <td className="px-2 py-4">
                    <p className="font-bold leading-5 wrap-anywhere text-slate-950">{item.name}</p>
                    <p className="mt-0.5 text-xs font-medium text-slate-500">SKU: {item.sku || "-"}</p>
                    <div className="mt-3 inline-flex items-center overflow-hidden rounded-lg border border-slate-300 bg-white">
                      <button
                        type="button"
                        aria-label={`Decrease ${item.name} quantity`}
                        disabled={item.quantity <= 1}
                        onClick={() => onQuantityChange(item.variantId, item.quantity - 1)}
                        className="cursor-pointer p-2 text-slate-500 transition hover:bg-slate-50 hover:text-[#ff625c] disabled:cursor-not-allowed"
                      >
                        <Minus size={14} />
                      </button>
                      <input
                        type="number"
                        aria-label={`Quantity for ${item.name}`}
                        min={1}
                        max={max}
                        className="w-10 border-x border-slate-300 py-2 text-center text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#ff625c]"
                        value={item.quantity}
                        onChange={(event) => onQuantityChange(item.variantId, Number(event.target.value))}
                      />
                      <button
                        type="button"
                        aria-label={`Increase ${item.name} quantity`}
                        disabled={item.quantity >= max}
                        onClick={() => onQuantityChange(item.variantId, item.quantity + 1)}
                        className="cursor-pointer p-2 text-slate-500 transition hover:bg-slate-50 hover:text-[#ff625c] disabled:cursor-not-allowed"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </td>
                  <td className="px-2 py-4 text-right text-sm font-semibold text-slate-700">{posMoney(item.unitPrice)}</td>
                  <td className="px-2 py-4 text-right">
                    <div className="flex items-center justify-end gap-3">
                      <span className="text-sm font-extrabold text-slate-950">{posMoney(item.unitPrice * item.quantity)}</span>
                      <button
                        type="button"
                        aria-label={`Remove ${item.name}`}
                        onClick={() => onRemove(item.variantId)}
                        className="cursor-pointer rounded-md bg-slate-100 p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {!cart.length && (
              <tr>
                <td colSpan={3} className="px-4 py-16 text-center">
                  <div className="mx-auto flex max-w-sm flex-col items-center">
                    <PackageSearch size={34} className="text-slate-300" />
                    <p className="mt-3 font-semibold text-slate-700">No products added yet</p>
                    <p className="mt-1 text-sm text-slate-500">Search product name or SKU above to add items.</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
