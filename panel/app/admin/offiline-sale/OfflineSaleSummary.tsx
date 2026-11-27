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
    ["Collected", posMoney(collected), CreditCard],
    ["Order total", posMoney(total), ReceiptText],
    ["Product search", "Ready", PackageSearch],
  ] as const;

  return (
    <aside className="rounded-2xl border border-secondary/15 bg-white p-5">
      <h2 className="text-base font-semibold text-gray-950">Counter Summary</h2>
      <p className="mt-1 text-sm leading-5 text-gray-500">Live order totals from the current filtered view.</p>
      <div className="mt-5 divide-y divide-gray-100">
        {rows.map(([label, value, Icon]) => (
          <div key={label} className="flex items-center justify-between gap-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <Icon size={17} className="shrink-0 text-secondary" />
              <span className="text-sm font-normal text-gray-600">{label}</span>
            </div>
            <span className="shrink-0 text-right text-sm font-medium tabular-nums text-gray-900">{value}</span>
          </div>
        ))}
      </div>
      {canCreate && <Link href={createOfflineSalePath} className={`mt-5 w-full ${posPrimary}`}>Start POS Order</Link>}
    </aside>
  );
}
