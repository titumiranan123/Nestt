"use client";

import { ChevronDown, Eye, MessageSquareText, Truck } from "lucide-react";
import Link from "next/link";
import { Fragment, useId, useState, type ReactNode } from "react";
import type { OrderRecord } from "@/features/orders/types";
import { OrderDownload } from "./OrderDownload";
import { OrdersTableCountSkeleton, OrdersTableRowsSkeleton } from "./OrdersSkeleton";
import { badgeClassForPayment, badgeClassForStatus, formatDate, formatMoney, formatTime, orderIconButton, paymentMethodLabel, readable } from "./orderUi";

export function OrdersTable({ orders, total, isLoading, canDownload, onRemark, onFulfillment, children }: {
  orders: OrderRecord[]; total: number; isLoading: boolean; canDownload: boolean;
  onRemark: (order: OrderRecord) => void; onFulfillment: (order: OrderRecord) => void; children?: ReactNode;
}) {
  const id = useId();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  return (
    <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
      <header className="flex items-center justify-between gap-3 border-b border-[#eef1f5] px-4 py-4 sm:px-6">
        <h2 className="text-lg font-semibold text-[#1a1a1a]">All Orders</h2>
        {isLoading ? <OrdersTableCountSkeleton /> : (
          <span className="rounded-full bg-gray-100 px-2 py-1 text-xs font-medium text-gray-600">{total.toLocaleString()} entries</span>
        )}
      </header>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1000px] text-left text-sm [&_:is(th,td)]:px-[21.5px]">
          <thead className="border-b border-gray-200 bg-white text-xs font-bold uppercase tracking-wide text-gray-500">
            <tr>{["Order ID", "Customer", "Amount", "Status", "Payment", "Delivery", "Date", "Action"].map((label, index) =>
              <th key={label} scope="col" className={`py-4 ${index === 3 || index === 4 || index === 5 || index === 7 ? "text-center" : ""}`}>{label}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-[#eef1f5]">
            {isLoading ? <OrdersTableRowsSkeleton canDownload={canDownload} /> : orders.map((order) => {
              const count = order.items.reduce((sum, item) => sum + item.quantity, 0);
              const isExpanded = !!expanded[order.id];
              const itemPanelId = `${id}-${order.id}`;
              const href = `/admin/orders/${order.id}`;
              const paymentMethod = order.payment?.method;
              return (
                <Fragment key={order.id}>
                  <tr className="transition-colors hover:bg-secondary/5">
                    <td className="whitespace-nowrap py-4 font-mono text-xs text-gray-500" title={order.orderCode}>
                      {order.orderCode.length > 10 ? (
                        <>
                          <span aria-hidden="true">{order.orderCode.slice(0, 10)}…</span>
                          <span className="sr-only">{order.orderCode}</span>
                        </>
                      ) : order.orderCode}
                    </td>
                    <td className="py-4">
                      <p className="font-medium text-[#1a1a1a]">{order.shippingName}</p>
                      <p className="text-xs text-gray-500">{order.shippingPhone}</p>
                    </td>
                    <td className="whitespace-nowrap py-4">
                      <p className="font-semibold text-[#1a1a1a]">{formatMoney(order.totalAmount)}</p>
                      <p className="text-xs text-gray-500">{count} item(s)</p>
                    </td>
                    <td className="py-4 text-center"><span className={`rounded border px-2 py-1 text-xs font-bold ${badgeClassForStatus(order.status)}`}>{readable(order.status)}</span></td>
                    <td className="py-4 text-center">
                      <span className={`rounded px-2 py-0.5 text-xs font-medium ${badgeClassForPayment(order.paymentStatus)}`}>{readable(order.paymentStatus)}</span>
                      <p className="mt-1 text-xs text-gray-500">
                        {paymentMethod === "CASH_ON_DELIVERY" ? <abbr title="Cash on Delivery" className="no-underline">COD</abbr> : paymentMethodLabel(paymentMethod)}
                      </p>
                    </td>
                    <td className="py-4 text-center">
                      <span className="rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs font-bold text-gray-700">{order.metadata?.courier?.provider ?? "Manual"}</span>
                      <p className="mt-1 max-w-44 truncate text-xs text-gray-500">{order.metadata?.courier?.trackingCode || order.shippingArea}</p>
                    </td>
                    <td className="whitespace-nowrap py-4 text-xs text-gray-500">
                      {order.createdAt ? (
                        <time dateTime={order.createdAt}>
                          <span className="block">{formatDate(order.createdAt)}</span>
                          <span className="block">{formatTime(order.createdAt)}</span>
                        </time>
                      ) : "—"}
                    </td>
                    <td className="py-4">
                      <div className="flex items-center justify-center gap-2">
                        <button type="button" className={orderIconButton} onClick={() => setExpanded((current) => ({ ...current, [order.id]: !isExpanded }))}
                          aria-expanded={isExpanded} aria-controls={itemPanelId} aria-label={isExpanded ? "Hide products" : "Show products"} title={isExpanded ? "Hide products" : "Show products"}>
                          <ChevronDown aria-hidden="true" size={16} className={isExpanded ? "rotate-180" : ""} />
                        </button>
                        <Link href={href} className={orderIconButton} aria-label="View Details" title="View Details"><Eye aria-hidden="true" size={16} /></Link>
                        {canDownload && <OrderDownload id={order.id} code={order.orderCode} iconOnly />}
                        <button type="button" className={orderIconButton} onClick={() => onFulfillment(order)} aria-label="Courier & Tracking" title="Courier & Tracking"><Truck aria-hidden="true" size={16} /></button>
                        <button type="button" className={orderIconButton} onClick={() => onRemark(order)} aria-label="Order Remarks" title="Order Remarks"><MessageSquareText aria-hidden="true" size={16} /></button>
                      </div>
                    </td>
                  </tr>
                  <tr id={itemPanelId} hidden={!isExpanded} className="bg-secondary/[0.03]">
                    <td colSpan={8} className="py-4">
                      <div className="rounded-xl border border-[#eef1f5] bg-white p-4">
                        <div className="mb-3 flex items-center justify-between"><p className="font-semibold text-[#1a1a1a]">Order products</p><span className="text-xs text-gray-500">{count} item(s)</span></div>
                        <ul className="grid gap-2">
                          {order.items.map((item) => <li key={item.id} className="flex items-center justify-between gap-4 rounded-lg border border-[#eef1f5] px-4 py-3">
                            <div><p className="font-medium">{item.productName}</p><p className="text-xs text-gray-500">{[item.variantName, item.sku].filter(Boolean).join(" · ")}</p></div>
                            <div className="text-right text-xs text-gray-500"><strong className="text-gray-950">{formatMoney(item.totalPrice)}</strong><p>Qty {item.quantity}</p></div>
                          </li>)}
                        </ul>
                      </div>
                    </td>
                  </tr>
                </Fragment>
              );
            })}
            {!isLoading && !orders.length && <tr><td colSpan={8} className="py-12 text-center text-gray-500">No orders found.</td></tr>}
          </tbody>
        </table>
      </div>
      {children}
    </section>
  );
}
