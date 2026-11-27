import { CreditCard, PackageSearch, ReceiptText, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { createOfflineSalePath } from "@/features/orders/pos-routes";
import type { OrderRecord } from "@/features/orders/types";
import { posMoney, posPrimary } from "./pos-ui";

export default function OfflineSaleSummary({ orders, canCreate }: { orders: OrderRecord[]; canCreate: boolean }) {
  const itemCount = orders.reduce(
    (sum, order) => sum + order.items.reduce((count, item) => count + item.quantity, 0),
    0,
  );
  const total = orders.reduce((sum, order) => sum + Number(order.totalAmount), 0);
  const collected = orders.reduce(
    (sum, order) => sum + Number(order.paymentStatus === "PAID" ? order.totalAmount : order.metadata?.posPaidAmount ?? 0),
    0,
  );
  const rows = [
    ["Orders shown", orders.length, ReceiptText],
    ["Items sold", itemCount, ShoppingCart],
    ["Collected/Total", collected === total ? posMoney(total) : `${posMoney(collected)} / ${posMoney(total)}`, CreditCard],
    ["Product search", "Ready", PackageSearch],
  ] as const;

  return (
    <aside className="rounded-2xl border border-secondary/15 bg-white p-4">
      <h2 className="text-lg font-bold text-gray-950">Counter Summary</h2>
      <p className="mt-1 text-sm text-gray-500">Live order totals from the current filtered view.</p>
      <div className="mt-6 space-y-3">
        {rows.map(([label, value, Icon]) => (
          <div key={label} className="flex items-center justify-between gap-2 rounded-xl bg-secondary/5 px-4 py-3">
            <div className="flex items-center gap-3">
              <Icon size={17} className="shrink-0 text-secondary" />
              <span className="text-sm font-semibold text-gray-700">{label}</span>
            </div>
            <span className="text-right font-bold text-gray-950">{value}</span>
          </div>
        ))}
      </div>
      {canCreate && <Link href={createOfflineSalePath} className={`mt-6 w-full ${posPrimary}`}>Start POS Order</Link>}
    </aside>
  );
}
