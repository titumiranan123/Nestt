import { Calendar, Download, Plus } from "lucide-react";
import { orderButton, orderPrimary } from "./orderUi";

export function OrdersHeader({ onExport, onCreate }: { onExport?: () => void; onCreate?: () => void }) {
  return (
    <header className="mb-5 flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white px-5 py-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-secondary">Order workspace</p>
        <h1 className="text-2xl font-bold text-gray-950">Orders</h1>
        <p className="mt-1 max-w-3xl text-sm text-gray-500">Monitor order flow, payment state, and fulfillment actions from a single operations table.</p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {onCreate && <button type="button" onClick={onCreate} className={`${orderPrimary} rounded-xl`}><Plus size={16} />Create order</button>}
        {onExport && <button type="button" onClick={onExport} className={`${orderButton} rounded-xl`}><Download size={16} />Export Orders</button>}
        <div className="flex items-center gap-2 rounded-xl border border-[#eef1f5] bg-white px-4 py-2 text-sm font-semibold text-gray-600">
          <Calendar size={14} className="text-secondary" /><span>Today</span>
        </div>
      </div>
    </header>
  );
}
