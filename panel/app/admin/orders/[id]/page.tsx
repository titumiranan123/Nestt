"use client";

import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ChevronRight,
  CircleAlert,
  Edit3,
  MailPlus,
  MessageSquare,
  ShieldCheck,
  Trash2,
  WalletCards,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { RemarkHistory } from "@/components/admin/orders/OrderCommunication";
import OrderCustomerSection from "@/components/admin/orders/OrderCustomerSection";
import { OrderDetailsErrorState, SectionShell } from "@/components/admin/orders/OrderDetailsScaffold";
import { OrderDetailsSkeleton } from "@/components/admin/orders/OrderDetailsSkeleton";
import { OrderDialog } from "@/components/admin/orders/OrderDialog";
import { OrderDownload } from "@/components/admin/orders/OrderDownload";
import { OrderEditDrawer } from "@/components/admin/orders/OrderEditDrawer";
import {
  canMarkPaid,
  FulfillmentPanel,
  OrderFulfillment,
  StatusEditor,
} from "@/components/admin/orders/OrderFulfillment";
import OrderItemsSection from "@/components/admin/orders/OrderItemsSection";
import OrderSummarySection from "@/components/admin/orders/OrderSummarySection";
import { OrderVendorDrawer } from "@/components/admin/orders/OrderVendorDrawer";
import {
  allowedStatuses,
  badgeClassForPayment,
  badgeClassForStatus,
  formatDateTime,
  formatMoney,
  orderButton,
  orderField,
  orderLabel,
  orderPrimary,
  paymentMethodLabel,
  readable,
} from "@/components/admin/orders/orderUi";
import { orderQueries, useOrderActions } from "@/features/orders/hooks";
import type { OrderRecord, ReturnActionStatus } from "@/features/orders/types";
import { usePermission } from "@/hooks/use-permission";
import { getErrorMessage } from "@/lib/api/errors";
import { confirmAdminAction } from "@/lib/admin-swal";

type ModalName = "edit" | "status" | "cancel" | "vendor" | "fulfillment";

export default function OrderDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const query = useQuery(orderQueries.detail(id));
  const [active, setActive] = useState<ModalName>();
  const { payment, remove } = useOrderActions(id);
  const canUpdate = usePermission("orders:update");
  const canDownload = usePermission("orders:download");
  const canDelete = usePermission("orders:delete");
  const close = () => setActive(undefined);

  if (query.isPending) return <OrderDetailsSkeleton />;
  if (!query.data) return <OrderDetailsErrorState onRetry={() => void query.refetch()} />;

  const order = query.data;
  const options = allowedStatuses(order);
  const shipping = [
    order.shippingAddress,
    order.shippingArea,
    order.shippingCity,
    order.shippingRegion,
    order.shippingPostalCode,
  ].filter((item): item is string => !!item);
  const billing = order.billingSameAsShipping
    ? shipping
    : [
        order.billingName,
        order.billingAddress,
        order.billingArea,
        order.billingCity,
        order.billingRegion,
        order.billingPostalCode,
      ].filter((item): item is string => !!item);
  const canEdit = canUpdate && ["PENDING", "CONFIRMED", "PROCESSING"].includes(order.status);
  const deletable =
    order.status === "CANCELLED" &&
    order.orderSource !== "ONLINE" &&
    ["UNPAID", "FAILED"].includes(order.paymentStatus) &&
    !order.items.some((item) => item.stockReserved) &&
    !order.payment?.transactions?.some((item) => item.status === "SUCCESS" || item.source === "SSL_COMMERZ");

  async function markPaid() {
    if (
      payment.isPending ||
      !(await confirmAdminAction("Mark payment as paid?", "This records a manual payment for this order."))
    )
      return;
    payment.mutate({ status: "PAID" });
  }

  async function deleteOrder() {
    if (
      remove.isPending ||
      !deletable ||
      !(await confirmAdminAction(
        `Delete ${order.orderCode}?`,
        "This permanently removes the cancelled order and its history.",
      ))
    )
      return;
    remove.mutate(undefined, { onSuccess: () => router.replace("/admin/orders") });
  }

  return (
    <div className="min-h-[calc(100vh-7rem)] rounded-2xl bg-gradient-to-b from-white/70 via-secondary/[0.04] to-secondary/[0.04]">
      <div className="mx-auto max-w-400 space-y-5">
        <header className="mb-5 flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white px-5 py-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 space-y-3">
            <nav
              aria-label="Order breadcrumbs"
              className="flex flex-wrap items-center gap-2 text-sm font-medium text-gray-500"
            >
              <Link href="/admin" className="inline-flex items-center gap-1 text-secondary">
                <ArrowLeft size={15} />
                Home
              </Link>
              <ChevronRight size={15} />
              <Link href="/admin/orders" className="text-secondary">
                Orders
              </Link>
              <ChevronRight size={15} />
              <span aria-current="page" className="wrap-anywhere">
                {order.orderCode}
              </span>
            </nav>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold text-gray-950">Order details</h1>
              <span
                className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${badgeClassForStatus(order.status)}`}
              >
                {readable(order.status)}
              </span>
            </div>
            <p className="text-sm text-gray-500">
              Review customer context, fulfillment progress, payment state, and order notes from one responsive
              operations view.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/admin/orders" className={orderButton}>
              <ArrowLeft size={16} />
              Back
            </Link>
            {canDownload && <OrderDownload id={id} code={order.orderCode} />}
            {canDownload && canUpdate && order.status !== "CANCELLED" && (
              <button type="button" className={orderPrimary} onClick={() => setActive("vendor")}>
                <MailPlus size={16} />
                Send to vendor
              </button>
            )}
            {canUpdate && (
              <button
                type="button"
                className={orderButton}
                disabled={!options.length}
                onClick={() => setActive("status")}
              >
                <Edit3 size={16} />
                Edit status
              </button>
            )}
            {canUpdate && (
              <button type="button" className={orderButton} disabled={!canEdit} onClick={() => setActive("edit")}>
                <Edit3 size={16} />
                Edit order
              </button>
            )}
            {canUpdate && canMarkPaid(order) ? (
              <button
                type="button"
                className={orderPrimary}
                disabled={payment.isPending}
                onClick={() => void markPaid()}
              >
                <WalletCards size={16} />
                {payment.isPending ? "Saving…" : "Mark paid"}
              </button>
            ) : (
              <span
                className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${badgeClassForPayment(order.paymentStatus)}`}
              >
                {readable(order.paymentStatus)}
              </span>
            )}
            {canUpdate && (
              <button
                type="button"
                className={orderButton}
                disabled={!options.includes("CANCELLED")}
                onClick={() => setActive("cancel")}
              >
                <CircleAlert size={16} />
                Cancel order
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                className={`${orderButton} border-red-200 text-red-700`}
                disabled={!deletable || remove.isPending}
                onClick={() => void deleteOrder()}
              >
                <Trash2 size={16} />
                Delete order
              </button>
            )}
          </div>
        </header>
        {(payment.error || remove.error) && (
          <p role="alert" className="rounded-xl border border-red-200 bg-white p-4 text-sm text-red-700">
            {getErrorMessage(payment.error ?? remove.error)}
          </p>
        )}
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0 space-y-4">
            <OrderSummarySection
              order={order}
              paymentStatus={order.paymentStatus}
              remarksCount={order.remarks?.length ?? 0}
              returnsCount={order.returns?.length ?? 0}
              totalItemCount={order.items.reduce((sum, item) => sum + item.quantity, 0)}
              totalValue={formatMoney(order.totalAmount)}
            />
            <OrderCustomerSection
              order={order}
              customerName={order.shippingName}
              shippingLines={shipping}
              billingLines={billing}
              paymentMethod={paymentMethodLabel(order.payment?.method)}
            />
            <OrderItemsSection items={order.items} />
          </div>
          <aside className="min-w-0 space-y-4 xl:sticky xl:top-24">
            <FulfillmentPanel order={order} onOpen={() => setActive("fulfillment")} />
            <OrderRemarksPanel order={order} canUpdate={canUpdate} />
            <OrderReturnsPanel order={order} canUpdate={canUpdate} />
          </aside>
        </div>
      </div>
      {active === "edit" && canEdit && <OrderEditDrawer order={order} onClose={close} />}
      {active === "fulfillment" && <OrderFulfillment order={order} canUpdate={canUpdate} onClose={close} />}
      {(active === "status" || active === "cancel") && (
        <OrderDialog
          open
          title="Edit order status"
          description="Update the order lifecycle and customer timeline visibility."
          onClose={close}
        >
          <div className="p-5">
            <StatusEditor order={order} canUpdate={canUpdate} cancelling={active === "cancel"} onSaved={close} />
          </div>
        </OrderDialog>
      )}
      {active === "vendor" && canUpdate && canDownload && <OrderVendorDrawer order={order} onClose={close} />}
    </div>
  );
}

function OrderRemarksPanel({ order, canUpdate }: { order: OrderRecord; canUpdate: boolean }) {
  const { remark } = useOrderActions(order.id);
  const [note, setNote] = useState("");

  return (
    <SectionShell
      icon={<MessageSquare size={18} />}
      title="Order remarks"
      description="Internal updates and order notes."
    >
      <div className="space-y-4 p-4">
        {order.notes && (
          <p className="rounded-xl bg-secondary/[0.03] p-3 text-sm whitespace-pre-wrap wrap-anywhere">{order.notes}</p>
        )}
        {canUpdate && (
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (note.trim() && !remark.isPending)
                remark.mutate({ note: note.trim(), isInternal: true }, { onSuccess: () => setNote("") });
            }}
          >
            <label className={orderLabel}>
              Internal note
              <textarea
                className={orderField}
                rows={3}
                maxLength={1000}
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />
            </label>
            <button type="submit" className={orderPrimary} disabled={!note.trim() || remark.isPending}>
              Save remark
            </button>
            {remark.error && (
              <p role="alert" className="text-sm text-red-700">
                {getErrorMessage(remark.error)}
              </p>
            )}
          </form>
        )}
        <RemarkHistory remarks={order.remarks} />
      </div>
    </SectionShell>
  );
}

function OrderReturnsPanel({ order, canUpdate }: { order: OrderRecord; canUpdate: boolean }) {
  const { orderReturn } = useOrderActions(order.id);
  if (!order.returns?.length) return null;
  async function update(returnId: string, status: ReturnActionStatus) {
    if (
      orderReturn.isPending ||
      !(await confirmAdminAction(
        `Mark return as ${readable(status).toLowerCase()}?`,
        `Update return request for ${order.orderCode}.`,
      ))
    )
      return;
    orderReturn.mutate({ returnId, status });
  }
  return (
    <SectionShell
      icon={<ShieldCheck size={18} />}
      title="Returns"
      description="Return requests recorded for this order."
    >
      <div className="space-y-3 p-4">
        {order.returns.map((entry) => {
          const actions: ReturnActionStatus[] =
            entry.status === "REQUESTED"
              ? ["APPROVED", "REJECTED"]
              : entry.status === "APPROVED"
                ? ["RECEIVED", "REJECTED"]
                : [];
          return (
            <article key={entry.id} className="rounded-xl border border-gray-200 bg-secondary/[0.03] p-3">
              <div className="flex flex-wrap justify-between gap-2">
                <strong className="text-sm">{readable(entry.status)}</strong>
                <time className="text-xs text-gray-500">{formatDateTime(entry.createdAt)}</time>
              </div>
              <p className="mt-1 text-sm text-gray-600">{entry.item.productName}</p>
              {entry.reason && <p className="mt-2 text-xs text-gray-500 wrap-anywhere">{entry.reason}</p>}
              {canUpdate && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {actions.map((action) => (
                    <button
                      key={action}
                      type="button"
                      className={orderButton}
                      disabled={orderReturn.isPending}
                      onClick={() => void update(entry.id, action)}
                    >
                      {readable(action)}
                    </button>
                  ))}
                </div>
              )}
            </article>
          );
        })}
        {orderReturn.error && (
          <p role="alert" className="text-sm text-red-700">
            {getErrorMessage(orderReturn.error)}
          </p>
        )}
      </div>
    </SectionShell>
  );
}
