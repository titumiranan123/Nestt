"use client";

import { FileText, MapPin, UserRound } from "lucide-react";
import {
  formatDate,
  formatTime,
  sourceLabel,
  type OrderDetails,
} from "./orderUi";
import { InfoRow, SectionShell } from "./OrderDetailsScaffold";
import { useState } from "react";

export default function OrderCustomerSection({
  billingLines,
  customerName,
  order,
  paymentMethod,
  shippingLines,
}: {
  billingLines: string[];
  customerName: string;
  order: OrderDetails;
  paymentMethod: string;
  shippingLines: string[];
}) {
  const [addressTab, setAddressTab] = useState<"shipping" | "billing">("shipping");
  const email = order.contactEmail || order.user?.email || order.guestEmail || "—";

  return (
    <SectionShell
      id="customer-info"
      icon={<UserRound size={18} />}
      title="Customer and shipping"
      description="Customer identity, delivery address, and billing snapshot."
      action={
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${order.billingSameAsShipping ? "border-emerald-100 bg-emerald-50 text-emerald-700" : "border-amber-100 bg-amber-50 text-amber-700"}`}
        >
          {order.billingSameAsShipping
            ? "Billing same as shipping"
            : "Separate billing"}
        </span>
      }
    >
      <div className="grid gap-4 p-4 xl:grid-cols-2">
        <div className="space-y-3">
          <div className="px-1 py-1">
            <p className="text-sm font-semibold text-gray-950">Customer</p>
            <div className="mt-2 grid gap-x-5 sm:grid-cols-2">
              <InfoRow label="Name" value={customerName} />
              <InfoRow
                label="Phone"
                value={order.shippingPhone || order.guestPhone || "-"}
              />
              <InfoRow
                label="Emergency contact"
                value={order.emergencyContactPhone || "-"}
              />
              <InfoRow label="Email" value={email} />
              <InfoRow
                label="Customer type"
                value={order.user ? "Registered account" : "Guest checkout"}
              />
            </div>
          </div>
          <div className="border-t border-gray-200 px-1 pt-3">
            <p className="flex items-center gap-2 text-sm font-semibold text-gray-950">
              <FileText size={16} className="text-secondary" />
              Key facts
            </p>
            <div className="mt-2 grid gap-x-5 sm:grid-cols-2">
              <InfoRow
                label="Order source"
                value={sourceLabel(order.orderSource)}
              />
              <InfoRow label="Payment method" value={paymentMethod || "-"} />
              <InfoRow
                label="Order date"
                value={
                  <div className="flex flex-col items-start leading-tight">
                    <span>{formatDate(order.createdAt)}</span>
                    <span className="text-xs font-medium text-gray-500">
                      {formatTime(order.createdAt)}
                    </span>
                  </div>
                }
              />
              <InfoRow
                label="Postal code"
                value={order.shippingPostalCode || order.billingPostalCode || "-"}
              />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white px-4 py-3">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-sm font-semibold text-gray-950">
              <MapPin size={16} className="text-secondary" />
              {addressTab === "shipping" ? "Shipping address" : "Billing address"}
            </p>
            <div className="flex rounded-lg bg-gray-100 p-1 text-xs font-semibold">
              {(["shipping", "billing"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setAddressTab(tab)}
                  className={`rounded-md px-3 py-1.5 capitalize transition ${addressTab === tab ? "bg-white text-secondary shadow-sm" : "text-gray-500"}`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-3">
            {addressTab === "shipping" ? (
              <>
                <InfoRow label="Recipient" value={order.shippingName || "-"} />
                <InfoRow label="Phone" value={order.shippingPhone || "-"} />
                <InfoRow
                  label="Address"
                  value={shippingLines.length ? shippingLines.join(", ") : "-"}
                />
              </>
            ) : (
              <>
                <InfoRow label="Name" value={order.billingName || "-"} />
                <InfoRow label="Phone" value={order.billingPhone || "-"} />
                <InfoRow
                  label="Address"
                  value={
                    billingLines.length
                      ? billingLines.join(", ")
                      : order.billingSameAsShipping
                        ? "Same as shipping"
                        : "-"
                  }
                />
              </>
            )}
          </div>
        </div>
      </div>
    </SectionShell>
  );
}
