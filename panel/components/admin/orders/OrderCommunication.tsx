"use client";

import { MessageSquareText, PhoneCall, Save } from "lucide-react";
import { useId, useState } from "react";
import { useOrderActions } from "@/features/orders/hooks";
import type { CallStatus, OrderRecord, RemarkType } from "@/features/orders/types";
import { getErrorMessage } from "@/lib/api/errors";
import { OrderDialog, OrderDialogFooter } from "./OrderDialog";
import { formatDateTime, orderButton, orderField, orderLabel, orderPrimary } from "./orderUi";

const remarkTypeLabels: Record<RemarkType, string> = {
  NOTE: "General note",
  CALL_ATTEMPT: "Call attempt",
  CALL_SUCCESS: "Call success",
  CALL_FAILED: "Call failed",
  SMS_SENT: "SMS sent",
  CUSTOMER_MESSAGE: "Customer message",
  ADMIN_MESSAGE: "Admin message",
  CALL: "Call log",
};
const remarkTypeOptions = Object.entries(remarkTypeLabels).filter(([type]) => type !== "CALL");

const callStatusLabels: Record<CallStatus, string> = {
  ANSWERED: "Answered",
  NO_ANSWER: "Not answered",
  BUSY: "Busy",
  SWITCHED_OFF: "Switched off",
  WRONG_NUMBER: "Wrong number",
};
const callStatusOptions = Object.entries(callStatusLabels);

export function RemarkHistory({ remarks = [] }: { remarks?: OrderRecord["remarks"] }) {
  return remarks.length ? (
    <div className="space-y-3">
      {remarks.map((remark) => (
        <article key={remark.id} className="rounded-2xl border border-secondary/10 bg-white p-4">
          <p className="font-semibold text-gray-950">{remarkTypeLabels[remark.type ?? "NOTE"]}</p>
          <p className="mt-1 text-xs text-gray-500">
            By {remark.createdByUser?.name ?? remark.createdBy?.name ?? "Staff"} ·{" "}
            {remark.isInternal ? "Staff only" : "Customer visible"}
          </p>
          {remark.callStatus && (
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-blue-50 px-2.5 py-1 font-semibold text-blue-600">
                {callStatusLabels[remark.callStatus]}
              </span>
              <span className="rounded-full bg-gray-50 px-2.5 py-1 text-gray-500">
                Called {formatDateTime(remark.calledAt)}
              </span>
            </div>
          )}
          <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-gray-700 wrap-anywhere">{remark.note}</p>
          <p className="mt-3 text-xs text-gray-500">Saved {formatDateTime(remark.createdAt)}</p>
        </article>
      ))}
    </div>
  ) : (
    <div className="rounded-2xl border border-dashed border-secondary/20 bg-white p-6 text-center">
      <MessageSquareText size={26} className="mx-auto text-secondary" />
      <p className="mt-3 text-sm font-semibold text-gray-800">No remarks yet</p>
      <p className="mt-1 text-xs text-gray-500">Add the first note so the operations team can track this order.</p>
    </div>
  );
}

export function OrderCommunication({
  order,
  onClose,
  canUpdate,
}: {
  order: OrderRecord;
  onClose: () => void;
  canUpdate: boolean;
}) {
  const { remark } = useOrderActions(order.id);
  const [type, setType] = useState<RemarkType>("NOTE");
  const [note, setNote] = useState("");
  const [callStatus, setCallStatus] = useState<CallStatus | "">("");
  const [calledAt, setCalledAt] = useState("");
  const [isInternal, setIsInternal] = useState(true);
  const historyTitleId = useId();
  const call = type === "CALL_ATTEMPT" || type === "CALL_SUCCESS" || type === "CALL_FAILED";
  const Icon = call ? PhoneCall : MessageSquareText;

  return (
    <OrderDialog
      open
      title="Order communication"
      description={`${order.orderCode} · ${order.shippingName}`}
      onClose={onClose}
      width="max-w-5xl"
      scrollBody={false}
    >
      <form
        className="flex h-full flex-col"
        onSubmit={(event) => {
          event.preventDefault();
          if (!canUpdate || remark.isPending || !note.trim() || (call && (!callStatus || !calledAt))) return;
          remark.mutate(
            {
              note: note.trim(),
              isInternal,
              type,
              ...(call && callStatus && { callStatus, calledAt: new Date(calledAt).toISOString() }),
            },
            { onSuccess: () => setNote("") },
          );
        }}
      >
        <div className="grid min-h-0 flex-1 grid-rows-[auto_minmax(17rem,1fr)] overflow-y-auto overscroll-contain [scrollbar-width:none] lg:grid-cols-[1.05fr_0.95fr] lg:grid-rows-[minmax(0,1fr)] lg:overflow-clip">
          <div className="space-y-5 border-b border-secondary/10 p-5 sm:p-6 lg:overflow-y-auto lg:overscroll-contain lg:border-b-0 lg:border-r lg:[scrollbar-width:none]">
            <div className="flex items-center gap-3 rounded-2xl bg-secondary/5 p-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white text-secondary">
                <Icon size={20} />
              </span>
              <div>
                <p className="font-semibold text-gray-950">{call ? "Customer call" : remarkTypeLabels[type]}</p>
                <p className="text-sm text-gray-500">Record communication and follow-up for this order.</p>
              </div>
            </div>
            <label className={orderLabel}>
              Remark type
              <select
                className={orderField}
                value={type}
                disabled={!canUpdate}
                onChange={(event) => setType(event.target.value as RemarkType)}
              >
                {remarkTypeOptions.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
            <div className="grid gap-4 md:grid-cols-2">
              <label className={orderLabel}>
                Call status
                <select
                  className={orderField}
                  value={call ? callStatus : ""}
                  required={call}
                  disabled={!call || !canUpdate}
                  onChange={(event) => setCallStatus(event.target.value as CallStatus | "")}
                >
                  <option value="">Select call outcome</option>
                  {callStatusOptions.map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
              <label className={orderLabel}>
                Called at
                <input
                  className={orderField}
                  type="datetime-local"
                  value={call ? calledAt : ""}
                  required={call}
                  disabled={!call || !canUpdate}
                  onChange={(event) => setCalledAt(event.target.value)}
                />
              </label>
            </div>
            <label className={orderLabel}>
              Remark note
              <textarea
                className={`${orderField} min-h-36`}
                required
                disabled={!canUpdate}
                maxLength={1000}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Write call summary, customer request, delivery instruction, or internal follow-up note…"
              />
            </label>
            <p className="text-right text-xs text-gray-500">{note.length}/1000</p>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={isInternal}
                disabled={!canUpdate}
                onChange={(event) => setIsInternal(event.target.checked)}
              />
              Visible to staff only
            </label>
            {remark.error && (
              <p role="alert" className="text-sm text-red-700">
                {getErrorMessage(remark.error)}
              </p>
            )}
          </div>
          <div className="flex min-h-0 min-w-0 flex-col gap-4 bg-[#fffafa] py-5 pl-5 pr-3 sm:py-6 sm:pl-6 sm:pr-4">
            <div className="flex shrink-0 items-center justify-between gap-3 pr-2">
              <div>
                <h3 id={historyTitleId} className="text-lg font-bold text-gray-950">Remark history</h3>
                <p className="text-sm text-gray-500">Latest communication logs for this order.</p>
              </div>
              <span className="shrink-0 rounded-full bg-white px-3 py-1 text-xs font-semibold text-gray-600">
                {order.remarks?.length ?? 0} logs
              </span>
            </div>
            <div
              role="region"
              aria-labelledby={historyTitleId}
              tabIndex={order.remarks?.length ? 0 : undefined}
              className="remark-history-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain pr-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-secondary"
            >
              <RemarkHistory remarks={order.remarks} />
            </div>
          </div>
        </div>
        <OrderDialogFooter>
          <button type="button" className={orderButton} onClick={onClose}>
            Close
          </button>
          {canUpdate && (
            <button
              type="submit"
              className={orderPrimary}
              disabled={remark.isPending || !note.trim() || (call && (!callStatus || !calledAt))}
            >
              <Save size={16} />
              {remark.isPending ? "Saving…" : "Save remark"}
            </button>
          )}
        </OrderDialogFooter>
      </form>
    </OrderDialog>
  );
}
