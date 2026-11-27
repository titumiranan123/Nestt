"use client";

import { AlertTriangle, CreditCard, Edit3, Save, Truck } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { useOrderActions } from "@/features/orders/hooks";
import type { OrderRecord, OrderStatus } from "@/features/orders/types";
import { getErrorMessage } from "@/lib/api/errors";
import { InfoRow, SectionShell } from "./OrderDetailsScaffold";
import { OrderDialog, OrderDialogFooter } from "./OrderDialog";
import {
  allowedStatuses,
  badgeClassForPayment,
  badgeClassForStatus,
  formatDateTime,
  gatewayManaged,
  orderButton,
  orderField,
  orderLabel,
  orderPrimary,
  orderStatuses,
  readable,
  workflow,
} from "./orderUi";

const panel = "rounded-2xl border border-secondary/10 bg-white p-5";

export function TrackingHistory({ order }: { order: OrderRecord }) {
  return (
    <div className="space-y-3">
      {[...(order.statusHistories ?? [])].reverse().map((history) => (
        <article key={history.id} className="rounded-xl border border-gray-200 bg-white p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${badgeClassForStatus(history.status)}`}
            >
              {readable(history.status)}
            </span>
            <time className="text-xs text-gray-500">{formatDateTime(history.createdAt)}</time>
          </div>
          {history.note && (
            <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700 wrap-anywhere">{history.note}</p>
          )}
          <p className="mt-2 text-xs text-gray-500">
            {history.isPublic ? "Customer timeline" : "Staff only"} · {readable(history.source)}
          </p>
        </article>
      ))}
      {!order.statusHistories?.length && (
        <p className="rounded-xl border border-dashed border-gray-200 bg-white p-4 text-sm text-gray-500">
          No tracking events yet.
        </p>
      )}
    </div>
  );
}

export function FulfillmentPanel({ order, onOpen }: { order: OrderRecord; onOpen: () => void }) {
  const courier = order.metadata?.courier;
  const steps = order.status === "CANCELLED" ? [order.status] : order.status === "RETURNED" ? [...workflow, order.status] : workflow;
  return (
    <SectionShell
      icon={<Truck size={18} />}
      title="Fulfillment & timeline"
      description="Courier status and current order lifecycle."
    >
      <div className="grid grid-cols-2 gap-x-4 px-4 py-3">
        <InfoRow label="Courier provider" value={courier?.provider || "Manual courier"} />
        <InfoRow label="Submission status" value={courier ? "Recorded manually" : "Not assigned"} />
        <InfoRow label="Tracking code" value={courier?.trackingCode || "Not assigned"} mono />
        <InfoRow label="Courier status" value={courier?.status || "Not available"} />
        <InfoRow label="Assigned at" value={formatDateTime(courier?.assignedAt)} />
        <InfoRow label="Last updated" value={formatDateTime(courier?.updatedAt)} />
        <div className="col-span-2 space-y-3 border-t border-gray-200 pt-3">
          <p className="text-[11px] font-semibold uppercase text-gray-500">Current lifecycle</p>
          <div className="flex flex-wrap gap-1.5">
            {steps.map((step, index) => (
              <span
                key={step}
                className={`rounded-full border px-2 py-1 text-[11px] font-semibold ${
                  index <= steps.indexOf(order.status)
                    ? "border-secondary/20 bg-secondary/10 text-secondary"
                    : "border-gray-200 text-gray-500"
                }`}
              >
                {readable(step)}
              </span>
            ))}
          </div>
          <button type="button" onClick={onOpen} className={orderButton}>
            <Truck size={15} />
            Courier &amp; Tracking
          </button>
        </div>
      </div>
    </SectionShell>
  );
}

export function canMarkPaid(order: OrderRecord) {
  return (
    !gatewayManaged(order) &&
    order.status !== "CANCELLED" &&
    ["UNPAID", "PENDING", "FAILED"].includes(order.paymentStatus)
  );
}

export function PaymentControl({ order, canUpdate }: { order: OrderRecord; canUpdate: boolean }) {
  const { payment } = useOrderActions(order.id);
  const [reference, setReference] = useState("");
  return (
    <section className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-gray-950">Payment status</h3>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-gray-500">
            <span>Current payment state</span>
            <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${badgeClassForPayment(order.paymentStatus)}`}>
              {readable(order.paymentStatus)}
            </span>
          </div>
        </div>
        {canUpdate && canMarkPaid(order) && (
          <button
            type="button"
            className={orderPrimary}
            onClick={() => payment.mutate({ status: "PAID", reference: reference.trim() || undefined })}
            disabled={payment.isPending}
          >
            <CreditCard size={16} />
            {payment.isPending ? "Saving…" : "Mark as paid"}
          </button>
        )}
      </div>
      {canUpdate && canMarkPaid(order) && (
        <label className={`mt-3 ${orderLabel}`}>
          Payment reference
          <input
            className={orderField}
            maxLength={255}
            value={reference}
            onChange={(event) => setReference(event.target.value)}
            placeholder="Optional transaction reference"
          />
        </label>
      )}
      {canUpdate &&
        !gatewayManaged(order) &&
        order.status !== "CANCELLED" &&
        !Number(order.metadata?.posPaidAmount ?? 0) &&
        order.payment?.method !== "CASH_ON_DELIVERY" &&
        ["UNPAID", "PENDING"].includes(order.paymentStatus) && (
          <button
            type="button"
            className="mt-3 inline-flex min-h-9 cursor-pointer items-center justify-center rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={payment.isPending}
            onClick={() => payment.mutate({ status: "FAILED", reference: reference.trim() || undefined })}
          >
            Mark as failed
          </button>
        )}
      {gatewayManaged(order) && <p className="mt-2 text-xs text-gray-500">Payment is managed by SSLCommerz.</p>}
      {payment.error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {getErrorMessage(payment.error)}
        </p>
      )}
    </section>
  );
}

export function StatusEditor({
  order,
  canUpdate,
  cancelling = false,
  onSaved,
}: {
  order: OrderRecord;
  canUpdate: boolean;
  cancelling?: boolean;
  onSaved?: () => void;
}) {
  const { status } = useOrderActions(order.id);
  const options = allowedStatuses(order);
  const [draft, setDraft] = useState<OrderStatus | null>(
    cancelling && options.includes("CANCELLED") ? "CANCELLED" : null,
  );
  const [note, setNote] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [confirm, setConfirm] = useState<"cancel" | "ship" | null>(null);
  const [reason, setReason] = useState("");
  const [typed, setTyped] = useState("");
  const valid = draft !== null && options.includes(draft) && canUpdate;
  const canCancel = options.includes("CANCELLED");
  useEffect(() => {
    if (cancelling && canCancel) setConfirm("cancel");
  }, [cancelling, canCancel]);

  function save() {
    if (!valid || !draft || status.isPending) return;
    if (draft === "CANCELLED" && (!reason.trim() || typed.trim().toUpperCase() !== "CANCEL")) return;
    status.mutate(
      {
        status: draft,
        note: note.trim() || undefined,
        isPublic,
        ...(draft === "CANCELLED" && { cancelReason: reason.trim() }),
      },
      {
        onSuccess: () => {
          setConfirm(null);
          setDraft(null);
          setNote("");
          setReason("");
          setTyped("");
          onSaved?.();
        },
      },
    );
  }

  return (
    <>
      <form
        className={`${panel} space-y-4`}
        onSubmit={(event) => {
          event.preventDefault();
          if (!valid || status.isPending) return;
          if (draft === "CANCELLED") setConfirm("cancel");
          else if (draft === "SHIPPED" && !order.metadata?.courier?.provider) setConfirm("ship");
          else save();
        }}
      >
        <div className="flex items-center gap-2">
          <Edit3 size={18} className="text-secondary" />
          <div>
            <h3 className="text-lg font-bold text-gray-950">Manual status update</h3>
            <p className="text-sm text-gray-500">Update the order status and customer timeline.</p>
          </div>
        </div>
        <label className={orderLabel}>
          Order status
          <select
            className={orderField}
            value={valid ? draft : order.status}
            disabled={!canUpdate || status.isPending}
            onChange={(event) => setDraft(event.target.value as OrderStatus)}
          >
            {orderStatuses.map((value) => (
              <option key={value} value={value} disabled={value !== order.status && !options.includes(value)}>
                {readable(value)}
              </option>
            ))}
          </select>
        </label>
        {!options.length && <p className="text-sm text-gray-500">No status change is available for this order.</p>}
        <label className={orderLabel}>
          Status note
          <textarea
            className={orderField}
            value={note}
            maxLength={1000}
            rows={3}
            disabled={!canUpdate}
            onChange={(event) => setNote(event.target.value)}
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={isPublic}
            disabled={!canUpdate}
            onChange={(event) => setIsPublic(event.target.checked)}
          />
          Show in customer timeline
        </label>
        {status.error && !confirm && (
          <p role="alert" className="text-sm text-red-700">
            {getErrorMessage(status.error)}
          </p>
        )}
        <button type="submit" className={orderPrimary} disabled={!valid || status.isPending}>
          <Save size={16} />
          {status.isPending ? "Saving…" : valid ? "Save status" : "Status unchanged"}
        </button>
      </form>
      {confirm && (
        <OrderDialog
          open
          modal
          width="max-w-2xl"
          title={confirm === "cancel" ? "Cancel order" : "Ship without courier assignment"}
          onClose={() => {
            if (!status.isPending) setConfirm(null);
          }}
        >
          <div className="space-y-5 p-5 sm:p-7">
            <div className="flex gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-red-50 text-red-600">
                <AlertTriangle size={20} />
              </span>
              <div>
                <h3 className="text-xl font-bold text-gray-950">
                  {confirm === "cancel" ? "Cancel this order?" : "Ship this order manually?"}
                </h3>
                <p className="text-sm text-gray-500">{order.orderCode}</p>
              </div>
            </div>
            <p className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
              {confirm === "cancel"
                ? "The order will be marked as cancelled and reserved stock will be returned to inventory."
                : "This updates the order to Shipped without a courier or tracking number."}
            </p>
            {confirm === "cancel" && (
              <>
                <label className={orderLabel}>
                  Cancel reason
                  <textarea
                    className={orderField}
                    value={reason}
                    maxLength={500}
                    rows={3}
                    onChange={(event) => setReason(event.target.value)}
                  />
                </label>
                <label className={orderLabel}>
                  Type CANCEL to confirm
                  <input
                    className={orderField}
                    value={typed}
                    maxLength={6}
                    onChange={(event) => setTyped(event.target.value.toUpperCase())}
                  />
                </label>
              </>
            )}
            {status.error && (
              <p role="alert" className="text-sm text-red-700">
                {getErrorMessage(status.error)}
              </p>
            )}
          </div>
          <OrderDialogFooter>
            <button
              type="button"
              className={orderButton}
              disabled={status.isPending}
              onClick={() => setConfirm(null)}
            >
              Back
            </button>
            <button
              type="button"
              className={orderPrimary}
              onClick={save}
              disabled={
                status.isPending ||
                !valid ||
                (confirm === "cancel" && (!reason.trim() || typed.trim().toUpperCase() !== "CANCEL"))
              }
            >
              {confirm === "cancel" ? "Confirm cancel" : "Confirm shipment"}
            </button>
          </OrderDialogFooter>
        </OrderDialog>
      )}
    </>
  );
}

export function OrderFulfillment({
  order,
  onClose,
  canUpdate,
}: {
  order: OrderRecord;
  onClose: () => void;
  canUpdate: boolean;
}) {
  const current = order.metadata?.courier;
  const historyTitleId = useId();

  return (
    <OrderDialog
      open
      title="Fulfillment control"
      description={`${order.orderCode} · ${order.shippingName}`}
      onClose={onClose}
      width="max-w-6xl"
      scrollBody={false}
    >
      <div className="flex h-full flex-col">
        <div className="grid min-h-0 flex-1 grid-rows-[auto_minmax(17rem,1fr)] overflow-y-auto overscroll-contain [scrollbar-width:none] lg:grid-cols-[1.05fr_0.95fr] lg:grid-rows-[minmax(0,1fr)] lg:overflow-clip">
          <div className="space-y-5 border-secondary/10 p-5 sm:p-6 lg:overflow-y-auto lg:overscroll-contain lg:border-r lg:[scrollbar-width:none]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-secondary/10 bg-white px-5 py-4">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase text-gray-500">Current status</p>
                <span className={`mt-2 inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${badgeClassForStatus(order.status)}`}>
                  {readable(order.status)}
                </span>
              </div>
              {current?.provider && (
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase text-gray-500">Courier</p>
                  <p className="mt-2 text-sm font-semibold text-gray-950 wrap-anywhere">{current.provider}</p>
                </div>
              )}
              {current?.trackingCode && (
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase text-gray-500">Tracking code</p>
                  <p className="mt-2 text-sm font-semibold text-gray-950 wrap-anywhere">{current.trackingCode}</p>
                </div>
              )}
            </div>
            <PaymentControl order={order} canUpdate={canUpdate} />
            <StatusEditor order={order} canUpdate={canUpdate} />
          </div>
          <div className="flex min-h-0 min-w-0 flex-col gap-4 bg-[#fffafa] py-5 pl-5 pr-3 sm:py-6 sm:pl-6 sm:pr-4">
            <div className="shrink-0 pr-2">
              <h3 id={historyTitleId} className="text-lg font-bold text-gray-950">Tracking history</h3>
              <p className="text-sm text-gray-500">Review changes to this order’s fulfillment status.</p>
            </div>
            <div role="region" aria-labelledby={historyTitleId} tabIndex={order.statusHistories?.length ? 0 : undefined} className="remark-history-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain pr-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-secondary">
              <TrackingHistory order={order} />
            </div>
          </div>
      </div>
      <OrderDialogFooter>
        <button type="button" className={orderButton} onClick={onClose}>
          Close
        </button>
      </OrderDialogFooter>
      </div>
    </OrderDialog>
  );
}
