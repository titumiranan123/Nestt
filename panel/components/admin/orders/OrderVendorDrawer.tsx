"use client";

import { Mail, Package, ReceiptText, Send } from "lucide-react";
import { useState } from "react";
import { useOrderActions } from "@/features/orders/hooks";
import type { OrderRecord } from "@/features/orders/types";
import { getErrorMessage } from "@/lib/api/errors";
import { OrderDialog, OrderDialogFooter } from "./OrderDialog";
import { formatMoney, orderButton, orderField, orderLabel, orderPrimary, orderSurface } from "./orderUi";

export function OrderVendorDrawer({ order, onClose }: { order: OrderRecord; onClose: () => void }) {
  const { vendor } = useOrderActions(order.id);
  const [recipient, setRecipient] = useState("");
  const [items, setItems] = useState(() => new Set(order.items.map((item) => item.id)));
  const [message, setMessage] = useState("");
  const [includeInvoice, setIncludeInvoice] = useState(false);
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const selected = order.items.filter((item) => items.has(item.id));

  function updateDraft(change: () => void) {
    change();
    setRequestId(crypto.randomUUID());
  }

  return (
    <OrderDialog
      open
      title="Send order to vendor"
      description={`Prepare the fulfillment email for ${order.orderCode}.`}
      onClose={() => {
        if (!vendor.isPending) onClose();
      }}
      width="max-w-5xl"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!selected.length || !recipient.trim() || vendor.isPending) return;
          vendor.mutate(
            {
              recipient: recipient.trim(),
              itemIds: selected.map((item) => item.id),
              message,
              includeInvoice,
              requestId,
            },
            { onSuccess: onClose },
          );
        }}
      >
        <div className="grid gap-5 p-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0 space-y-4">
            <section className={`${orderSurface} p-4`}>
              <h3 className="flex items-center gap-2 text-base font-semibold">
                <Mail size={18} className="text-secondary" />
                Vendor recipient
              </h3>
              <label className={`mt-3 ${orderLabel}`}>
                Vendor email
                <input
                  className={orderField}
                  type="email"
                  required
                  maxLength={255}
                  value={recipient}
                  onChange={(event) => updateDraft(() => setRecipient(event.target.value))}
                />
              </label>
            </section>
            <section className={`${orderSurface} p-4`}>
              <h3 className="flex items-center gap-2 text-base font-semibold">
                <Package size={18} className="text-secondary" />
                Order items
              </h3>
              <ul className="mt-3 space-y-2">
                {order.items.map((item) => (
                  <li key={item.id}>
                    <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-gray-200 p-3 text-sm font-semibold">
                      <input
                        type="checkbox"
                        checked={items.has(item.id)}
                        onChange={(event) => {
                          const checked = event.target.checked;
                          updateDraft(() =>
                            setItems((current) => {
                              const next = new Set(current);
                              if (checked) next.add(item.id);
                              else next.delete(item.id);
                              return next;
                            }),
                          );
                        }}
                      />
                      <span>
                        {item.productName} · Qty {item.quantity}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </section>
            <section className={`${orderSurface} space-y-3 p-4`}>
              <h3 className="flex items-center gap-2 text-base font-semibold">
                <ReceiptText size={18} className="text-secondary" />
                Invoice &amp; instructions
              </h3>
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={includeInvoice}
                  onChange={(event) => updateDraft(() => setIncludeInvoice(event.target.checked))}
                />
                Attach full invoice PDF
              </label>
              {includeInvoice && (
                <p className="text-xs text-gray-600">
                  The invoice includes all order items and the customer’s billing details.
                </p>
              )}
              <label className={orderLabel}>
                Message to vendor
                <textarea
                  className={orderField}
                  maxLength={3000}
                  rows={4}
                  value={message}
                  onChange={(event) => updateDraft(() => setMessage(event.target.value))}
                />
              </label>
            </section>
          </div>
          <aside className={`${orderSurface} h-fit space-y-4 bg-secondary/[0.03] p-5`}>
            <h3 className="text-xl font-bold">Review vendor email</h3>
            <div className="rounded-xl border border-gray-200 bg-white p-4 text-sm wrap-anywhere">
              <p>
                <strong>To</strong> {recipient || "—"}
              </p>
              <p className="mt-2">
                <strong>Subject</strong> Nestt order {order.orderCode}
              </p>
              <p className="mt-4 font-semibold">Included products</p>
              <ul className="mt-2 space-y-2">
                {selected.map((item) => (
                  <li key={item.id}>
                    {item.quantity} × {item.productName}
                    {item.variantName ? ` · ${item.variantName}` : ""}
                  </li>
                ))}
              </ul>
              <p className="mt-3 whitespace-pre-wrap">{message}</p>
              {includeInvoice && (
                <p className="mt-3 text-xs text-gray-500">
                  Order invoice attached · {formatMoney(order.totalAmount)}
                </p>
              )}
            </div>
            {vendor.error && (
              <p role="alert" className="text-sm text-red-700">
                {getErrorMessage(vendor.error)}
              </p>
            )}
          </aside>
        </div>
        <OrderDialogFooter>
          <button type="button" className={orderButton} disabled={vendor.isPending} onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            className={orderPrimary}
            disabled={!selected.length || !recipient.trim() || vendor.isPending}
          >
            <Send size={16} />
            {vendor.isPending ? "Sending…" : "Send to vendor"}
          </button>
        </OrderDialogFooter>
      </form>
    </OrderDialog>
  );
}
