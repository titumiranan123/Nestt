"use client";

import { Download, FileDown } from "lucide-react";
import { useState } from "react";
import { offlineOrdersApi, ordersApi } from "@/features/orders/api";
import type { OrderFilters } from "@/features/orders/types";
import { getErrorMessage } from "@/lib/api/errors";
import { OrderDialog, OrderDialogFooter } from "./OrderDialog";
import { saveOrderFile } from "./OrderDownload";
import { orderButton, orderField, orderLabel, orderPrimary, readable } from "./orderUi";

export function OrderExportDialog({
  filters,
  offline = false,
  onClose,
}: {
  filters: Omit<OrderFilters, "page" | "pageSize">;
  offline?: boolean;
  onClose: () => void;
}) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pos = offline || filters.orderSource === "POS";
  const invalid = !!from && !!to && from > to;

  async function download() {
    setBusy(true);
    setError("");
    try {
      const file = await (offline ? offlineOrdersApi : ordersApi).export(filters, from, to);
      saveOrderFile(file, pos ? "nestt-offline-orders.csv" : "nestt-orders.csv");
      onClose();
    } catch (cause) {
      setError(getErrorMessage(cause, "Unable to export orders."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <OrderDialog
      open
      modal
      width={pos ? "max-w-xl" : "max-w-2xl"}
      title={pos ? "Export data" : "Export orders"}
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!busy && !invalid) void download();
        }}
      >
        <div className={pos ? "p-6" : "flex gap-4 p-5 sm:p-6"}>
          {!pos && (
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-secondary/10 text-secondary">
              <FileDown size={22} />
            </span>
          )}
          <div className="min-w-0 flex-1 space-y-4">
            <div>
              {pos && <h3 className="mb-2 text-xl font-semibold text-gray-950">Export offline orders</h3>}
              <p className="text-sm leading-6 text-gray-500">
                Download {pos ? "all filtered POS orders" : "the full filtered order list"}. Add a date range to
                export a specific period.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ...(pos ? [["Source", "POS"]] : []),
                ["Search", filters.search || "All"],
                ["Status", filters.status ? readable(filters.status) : "All"],
                ["Payment", filters.paymentStatus ? readable(filters.paymentStatus) : "All"],
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl border border-[#f1dfd9] bg-secondary/[0.03] p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-gray-500">{label}</p>
                  <p className="mt-2 text-sm font-semibold text-gray-950 wrap-anywhere">{value}</p>
                </div>
              ))}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className={orderLabel}>
                From date
                <input
                  className={orderField}
                  type="date"
                  max={to || undefined}
                  value={from}
                  onChange={(event) => setFrom(event.target.value)}
                />
              </label>
              <label className={orderLabel}>
                To date
                <input
                  className={orderField}
                  type="date"
                  min={from || undefined}
                  value={to}
                  onChange={(event) => setTo(event.target.value)}
                />
              </label>
            </div>
            {(invalid || error) && (
              <p role="alert" className="text-sm text-red-700">
                {error || "End date must be on or after the start date."}
              </p>
            )}
          </div>
        </div>
        <OrderDialogFooter>
          <button type="button" className={orderButton} disabled={busy} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={`${orderPrimary} min-w-36`} disabled={busy || invalid}>
            <Download size={16} />
            {busy ? "Downloading…" : "Download"}
          </button>
        </OrderDialogFooter>
      </form>
    </OrderDialog>
  );
}
