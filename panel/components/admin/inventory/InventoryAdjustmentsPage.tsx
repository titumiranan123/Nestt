"use client";

import { useState } from "react";
import { Download, ClipboardList } from "lucide-react";
import { AdjustmentFilters } from "@/components/admin/inventory/AdjustmentFilters";
import { AdjustmentHistoryTable } from "@/components/admin/inventory/AdjustmentHistoryTable";
import { useAdjustmentLog } from "@/features/inventory/hooks";
import { exportAdjustmentHistory, matchesInventorySearch } from "@/features/inventory/utils";

export function AdjustmentHistory() {
  const request = useAdjustmentLog();
  const [query, setQuery] = useState("");
  const [type, setType] = useState("ALL");
  const visibleHistory = request.data?.movements.filter((entry) =>
    (type === "ALL" || entry.type === type) && matchesInventorySearch(query, entry.sku, entry.product, entry.reason),
  );

  return <section id="movement-log" className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4 sm:px-5"><div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-lg bg-brand-soft text-brand"><ClipboardList size={17} /></span><div><p className="text-sm font-bold text-gray-900">Movement log</p><p className="mt-0.5 text-xs text-gray-500">Search and filter your inventory activity</p></div></div><button type="button" disabled={!visibleHistory} onClick={() => { if (visibleHistory) exportAdjustmentHistory(visibleHistory); }} className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-bold text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50"><Download size={15} />Export log</button></div>
    <AdjustmentFilters query={query} type={type} onQuery={setQuery} onType={setType} /><AdjustmentHistoryTable items={visibleHistory} request={request} />
  </section>;
}
