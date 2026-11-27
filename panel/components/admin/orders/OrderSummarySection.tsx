import { BadgeCheck, CreditCard, ReceiptText, Truck } from "lucide-react";
import {
  badgeClassForPayment,
  badgeClassForSource,
  badgeClassForStatus,
  formatDateTime,
  formatMoney,
  paymentLabel,
  sourceLabel,
  statusLabel,
  type OrderDetails,
} from "./orderUi";
import { MetricCard } from "./OrderDetailsScaffold";

export default function OrderSummarySection({
  order,
  paymentStatus,
  remarksCount,
  returnsCount,
  totalItemCount,
  totalValue,
}: {
  order: OrderDetails;
  paymentStatus: string;
  remarksCount: number;
  returnsCount: number;
  totalItemCount: number;
  totalValue: string;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="border-b border-gray-200 bg-linear-to-r from-secondary/[0.03] to-white px-5 py-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-500">
              Live order snapshot
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="wrap-anywhere text-2xl font-bold text-gray-950">
                {order.orderCode?.trim() ?? "UNKNOWN"}
              </h2>
              <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${badgeClassForStatus(order.status)}`}>
                {statusLabel(order.status)}
              </span>
              <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${badgeClassForPayment(paymentStatus)}`}>
                {paymentLabel(paymentStatus)}
              </span>
              <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${badgeClassForSource(order.orderSource)}`}>
                {sourceLabel(order.orderSource)}
              </span>
            </div>
            <p className="text-sm text-gray-500">
              Created {formatDateTime(order.createdAt)}
              {order.updatedAt ? ` • Updated ${formatDateTime(order.updatedAt)}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {[[totalItemCount, "items"], [remarksCount, "notes"], [returnsCount, "returns"]].map(([value, label]) => (
              <span key={label} className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-gray-600">
                {value} {label}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard icon={<ReceiptText size={18} />} label="Subtotal" value={formatMoney(order.subTotal)} hint="Item value before shipping and discount" />
        <MetricCard icon={<Truck size={18} />} label="Shipping" value={formatMoney(order.shippingCharge)} hint="Delivery fee collected on this order" />
        <MetricCard icon={<BadgeCheck size={18} />} label="Discount" value={formatMoney(order.discountAmount)} hint="Coupon or promotional deduction" />
        <MetricCard icon={<CreditCard size={18} />} label="Grand total" value={totalValue} hint="Final payable amount" />
      </div>
    </section>
  );
}
