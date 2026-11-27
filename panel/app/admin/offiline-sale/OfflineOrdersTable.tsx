import Link from "next/link";
import { Eye } from "lucide-react";
import { formatDate, formatTime } from "@/components/admin/orders/orderUi";
import { TablePagination } from "@/components/admin/shared/TablePagination";
import type { OrderRecord } from "@/features/orders/types";
import { posMoney } from "./pos-ui";

export default function OfflineOrdersTable({
  orders,
  total,
  page,
  pageSize,
  loading,
  onPage,
}: {
  orders: OrderRecord[];
  total: number;
  page: number;
  pageSize: number;
  loading: boolean;
  onPage: (page: number) => void;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-secondary/15 bg-white">
      <div className="border-b border-secondary/15 px-2 py-4">
        <h2 className="text-lg font-bold text-gray-950">Recent Offline Orders</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[850px] table-fixed text-left text-sm [&_tr>*:first-child]:pl-5 [&_tr>*:last-child]:pr-5">
          <colgroup>
            <col className="w-[120px]" />
            <col />
            <col className="w-[60px]" />
            <col className="w-[95px]" />
            <col className="w-[120px]" />
            <col className="w-[120px]" />
            <col className="w-[85px]" />
          </colgroup>
          <thead className="border-b border-secondary/15 bg-secondary/[0.04] text-xs font-bold uppercase tracking-[0.14em] text-gray-600">
            <tr>
              {["Order", "Customer", "Items", "Payment", "Amount", "Date", "Actions"].map((label) => (
                <th key={label} scope="col" className={`px-0 py-4 ${label === "Actions" ? "text-right" : ""}`}>{label}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 bg-white">
            {orders.map((order) => (
              <tr key={order.id}>
                <td className="py-4 pr-2 font-mono text-xs text-gray-600 wrap-anywhere">#{order.orderCode || order.id.slice(0, 10)}</td>
                <td className="px-0 py-4">
                  <p className="font-semibold text-gray-950 wrap-anywhere">{order.shippingName || order.user?.email || "Walk-in customer"}</p>
                  <p className="text-xs text-gray-500 whitespace-nowrap">Phone: {order.shippingPhone || "-"}</p>
                  <p className="text-xs text-gray-500 whitespace-nowrap">Emergency: {order.emergencyContactPhone || "-"}</p>
                </td>
                <td className="px-0 py-4">{order.items.reduce((count, item) => count + item.quantity, 0)}</td>
                <td className="px-0 py-4">
                  <span className={`inline-flex items-center rounded-lg px-2 py-0.5 text-xs font-semibold ${order.paymentStatus === "PAID" ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}`}>
                    {order.paymentStatus}
                  </span>
                </td>
                <td className="whitespace-nowrap px-0 py-4 font-semibold text-gray-950">{posMoney(order.totalAmount)}</td>
                <td className="whitespace-nowrap px-0 py-4 text-sm text-gray-500">
                  <time dateTime={order.createdAt}>
                    <span className="block">{formatDate(order.createdAt)}</span>
                    <span className="block">{formatTime(order.createdAt)}</span>
                  </time>
                </td>
                <td className="px-0 py-4 text-right">
                  <Link href={`/admin/orders/${order.id}`} aria-label={`View ${order.orderCode}`} className="inline-flex size-9 items-center justify-center rounded-lg border border-gray-200 text-gray-600 hover:bg-secondary/5 hover:text-secondary">
                    <Eye size={16} />
                  </Link>
                </td>
              </tr>
            ))}
            {!orders.length && (
              <tr>
                <td colSpan={7} className="px-5 py-16 text-center text-gray-500">
                  {loading ? "Loading offline orders…" : "No offline orders found."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {page > 1 || total > pageSize ? (
        <div className="[&_nav]:flex-wrap">
          <TablePagination total={total} page={page} pageSize={pageSize} pageCount={Math.ceil(total / pageSize)} itemLabel="entries" onPage={onPage} />
        </div>
      ) : (
        <div className="border-t border-secondary/15 px-5 py-3 text-sm text-gray-500">
          Showing {orders.length} of {total} entries
        </div>
      )}
    </section>
  );
}
