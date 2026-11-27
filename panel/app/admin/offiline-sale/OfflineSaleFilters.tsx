import { Search, X } from "lucide-react";
import { orderStatuses, readable } from "@/components/admin/orders/orderUi";
import type { OrderStatus, PaymentStatus } from "@/features/orders/types";
import { posButton } from "./pos-ui";

const selectClass =
  "w-full rounded-xl border border-secondary/15 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition focus:border-secondary focus:ring-3 focus:ring-secondary/15 min-[480px]:px-3.5 min-[480px]:py-2.5";

export default function OfflineSaleFilters({
  search,
  status,
  paymentStatus,
  onSearch,
  onSearchSubmit,
  onFilter,
  onReset,
}: {
  search: string;
  status?: OrderStatus;
  paymentStatus?: PaymentStatus;
  onSearch: (value: string) => void;
  onSearchSubmit: () => void;
  onFilter: (name: "status" | "paymentStatus", value: string) => void;
  onReset: () => void;
}) {
  return (
    <div className="@container rounded-xl border border-[#f1dfd9] bg-white p-3">
      <div className="grid gap-2 @min-[530px]:grid-cols-[minmax(0,1fr)_110px_125px_110px] @min-[530px]:items-center xl:gap-3">
        <label className="relative flex min-w-0 items-center gap-2 rounded-xl border border-secondary/15 px-2 transition focus-within:border-secondary focus-within:ring-3 focus-within:ring-secondary/15">
          <Search size={16} className="pointer-events-none shrink-0 text-gray-400" />
          <input
            type="search"
            value={search}
            maxLength={100}
            aria-label="Search offline orders"
            placeholder="Search order, customer, or phone"
            className="w-full min-w-0 py-2 pr-3 text-sm text-gray-900 outline-none placeholder:text-gray-400 min-[480px]:py-2.5"
            onChange={(event) => onSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") onSearchSubmit();
            }}
          />
        </label>
        <select aria-label="Order status" className={selectClass} value={status ?? ""} onChange={(event) => onFilter("status", event.target.value)}>
          <option value="">All status</option>
          {orderStatuses.map((value) => <option key={value} value={value}>{readable(value)}</option>)}
        </select>
        <select aria-label="Payment status" className={selectClass} value={paymentStatus ?? ""} onChange={(event) => onFilter("paymentStatus", event.target.value)}>
          <option value="">All payment</option>
          <option value="UNPAID">Unpaid</option>
          <option value="PAID">Paid</option>
          {paymentStatus && paymentStatus !== "UNPAID" && paymentStatus !== "PAID" && (
            <option value={paymentStatus}>{readable(paymentStatus)}</option>
          )}
        </select>
        <button type="button" className={posButton} onClick={onReset}><X size={16} /> Reset</button>
      </div>
    </div>
  );
}
