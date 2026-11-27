"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Download, Plus } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { OrderExportDialog } from "@/components/admin/orders/OrderExportDialog";
import { orderStatuses, paymentStatuses } from "@/components/admin/orders/orderUi";
import { offlineOrderQueries } from "@/features/orders/hooks";
import { createOfflineSalePath, offlineSalePath } from "@/features/orders/pos-routes";
import type { OfflineOrderFilters } from "@/features/orders/types";
import { usePermission } from "@/hooks/use-permission";
import OfflineOrdersTable from "./OfflineOrdersTable";
import OfflineSaleFilters from "./OfflineSaleFilters";
import OfflineSaleSummary from "./OfflineSaleSummary";
import { posButton, posPrimary } from "./pos-ui";

function updateFilters(
  name: "search" | "status" | "paymentStatus" | "page",
  value: string,
  search?: string,
) {
  const next = new URLSearchParams(window.location.search);
  if (search !== undefined) {
    if (search) next.set("search", search);
    else next.delete("search");
  }
  if (value) next.set(name, value);
  else next.delete(name);
  if (name !== "page") next.delete("page");
  const query = next.toString();
  const href = query ? `${offlineSalePath}?${query}` : offlineSalePath;
  if (href === window.location.pathname + window.location.search) return;
  if (name === "search") window.history.replaceState(null, "", href);
  else window.history.pushState(null, "", href);
}

export default function OfflineSalePage() {
  return (
    <Suspense fallback={<p role="status" className="p-5 text-sm text-gray-500">Loading offline orders…</p>}>
      <OfflineSale />
    </Suspense>
  );
}

function OfflineSale() {
  const canCreate = usePermission("orders:create");
  const canExport = usePermission("orders:export");
  const params = useSearchParams();
  const [exportFilters, setExportFilters] = useState<OfflineOrderFilters | null>(null);
  const searchValue = (params.get("search") ?? "").slice(0, 100);
  const [search, setSearch] = useState(searchValue);
  const status = orderStatuses.find((value) => value === params.get("status"));
  const paymentStatus = paymentStatuses.find((value) => value === params.get("paymentStatus"));
  const requestedPage = Number(params.get("page"));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const filters: OfflineOrderFilters = { page, pageSize: 10, search: searchValue.trim() || undefined, status, paymentStatus };
  const request = useQuery(offlineOrderQueries.list(filters));
  const orders = request.data?.items ?? [];

  useEffect(() => {
    function restoreSearch() {
      const previous = new URLSearchParams(window.location.search).get("search");
      setSearch(previous?.slice(0, 100) ?? "");
    }
    window.addEventListener("popstate", restoreSearch);
    return () => window.removeEventListener("popstate", restoreSearch);
  }, []);

  useEffect(() => {
    if (search.trim() === searchValue) return;
    const timer = window.setTimeout(() => updateFilters("search", search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search, searchValue]);

  return (
    <>
      <header className="mb-5 overflow-hidden rounded-3xl border border-[#f1dfd9] bg-white px-5 py-5 shadow-[0_20px_50px_rgba(15,23,42,0.05)] sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <nav aria-label="Breadcrumb" className="mb-2 flex flex-wrap items-center gap-1 text-xs font-semibold uppercase tracking-[0.2em] text-secondary/80">
              <Link href="/admin" className="transition hover:text-secondary">Dashboard</Link>
              <ChevronRight size={12} className="text-secondary/40" />
              <span aria-current="page">Offline Sale</span>
            </nav>
            <h1 className="text-2xl font-semibold tracking-tight text-gray-950 sm:text-3xl">Offline Sale</h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-gray-600">
              Create POS orders, search products, apply discounts, and collect payment from a focused counter workspace.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {canExport && (
              <button type="button" className={posButton} onClick={() => setExportFilters({ ...filters, search: search.trim() || undefined })}>
                <Download size={16} /> Export Orders
              </button>
            )}
            {canCreate && (
              <Link href={createOfflineSalePath} className={posPrimary}>
                <Plus size={16} /> Create Offline Order
              </Link>
            )}
          </div>
        </div>
      </header>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-5">
          <OfflineSaleFilters
            search={search}
            status={status}
            paymentStatus={paymentStatus}
            onSearch={setSearch}
            onSearchSubmit={() => updateFilters("search", search.trim())}
            onFilter={(name, value) => updateFilters(name, value, search.trim())}
            onReset={() => {
              setSearch("");
              window.history.pushState(null, "", offlineSalePath);
            }}
          />
          {request.error ? (
            <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-5 py-12 text-center text-red-700">
              <p className="font-semibold">Unable to load offline orders. Please try again.</p>
              <p className="mt-1 text-sm">Try changing the search or refreshing the page.</p>
              <button type="button" className={`mt-3 ${posButton}`} onClick={() => void request.refetch()}>Try again</button>
            </div>
          ) : (
            <OfflineOrdersTable
              orders={orders}
              total={request.data?.total ?? 0}
              page={request.data?.page ?? page}
              pageSize={filters.pageSize}
              loading={request.isPending}
              onPage={(value) => {
                if (search.trim() !== searchValue) updateFilters("search", search.trim());
                else updateFilters("page", value === 1 ? "" : String(value));
              }}
            />
          )}
        </div>
        {!request.error && <OfflineSaleSummary orders={orders} canCreate={canCreate} />}
      </div>
      {exportFilters && <OrderExportDialog offline filters={exportFilters} onClose={() => setExportFilters(null)} />}
    </>
  );
}
