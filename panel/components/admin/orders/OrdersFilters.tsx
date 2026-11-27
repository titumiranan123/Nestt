import { ChevronDown, Search } from "lucide-react";
import { orderField, orderStatuses, paymentStatuses, readable } from "./orderUi";

export function OrdersFilters({ search, status, payment, onSearch, onStatus, onPayment }: {
  search: string; status: string; payment: string;
  onSearch: (value: string) => void; onStatus: (value: string) => void; onPayment: (value: string) => void;
}) {
  return (
    <div className="mb-5 grid gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm md:grid-cols-3">
      <div className="relative">
        <select className={`${orderField} cursor-pointer appearance-none pl-4 pr-10`} aria-label="Filter by status" value={status} onChange={(event) => onStatus(event.target.value)}>
          <option value="">Filter By Status</option>
          {orderStatuses.map((option) => <option key={option} value={option}>{readable(option)}</option>)}
        </select>
        <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-500" />
      </div>
      <div className="relative">
        <select className={`${orderField} cursor-pointer appearance-none pl-4 pr-10`} aria-label="Filter by payment" value={payment} onChange={(event) => onPayment(event.target.value)}>
          <option value="">Payment Status</option>
          {paymentStatuses.map((option) => <option key={option} value={option}>{readable(option)}</option>)}
        </select>
        <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-500" />
      </div>
      <div className="relative">
        <input type="search" className={`${orderField} pl-4 pr-10`} aria-label="Search orders" placeholder="Order ID, Name or Phone"
          value={search} onChange={(event) => onSearch(event.target.value)} />
        <Search size={18} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-500" />
      </div>
    </div>
  );
}
