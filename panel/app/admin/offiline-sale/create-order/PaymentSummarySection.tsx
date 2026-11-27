import { CreditCard } from "lucide-react";
import { posMoney } from "../pos-ui";
import type { PosPaymentMethod } from "./types";

const numericInput = "border border-slate-300 text-right font-semibold text-slate-900 outline-none transition focus:border-[#ff625c] focus:ring-2 focus:ring-[#ff625c]/10";
const fieldLabel = "mb-1.5 block text-xs font-bold uppercase tracking-[0.06em] text-slate-500";

export default function PaymentSummarySection({
  subtotal,
  couponDiscount,
  shippingCharge,
  total,
  paymentMethod,
  discount,
  paidAmount,
  submitting,
  updating,
  error,
  onDiscountChange,
  onPaidAmountChange,
  onPaymentMethodChange,
}: {
  subtotal: number;
  couponDiscount: number;
  shippingCharge: number;
  total: number;
  paymentMethod: PosPaymentMethod;
  discount: string;
  paidAmount: string;
  submitting: boolean;
  updating: boolean;
  error?: string;
  onDiscountChange: (value: string) => void;
  onPaidAmountChange: (value: string) => void;
  onPaymentMethodChange: (value: PosPaymentMethod) => void;
}) {
  const amountDue = Math.max(0, total - Number(paidAmount));

  return (
    <aside className="overflow-hidden rounded-md border border-[#f2ddd8] bg-white xl:sticky xl:top-4 xl:self-start">
      <div className="border-b border-slate-100 px-5 py-4">
        <div className="flex items-center gap-2 text-[#ff625c]">
          <CreditCard size={18} />
          <p className="text-xs font-bold uppercase tracking-widest">Checkout</p>
        </div>
        <h2 className="mt-1 text-xl font-bold tracking-[-0.02em] text-slate-950">Payment summary</h2>
        <p className="mt-1 text-sm leading-5 text-slate-500">Review totals and collect payment.</p>
      </div>
      <div className="space-y-4 p-5">
        <div className="space-y-3 border-b border-slate-100 pb-4">
          <SummaryRow label="Subtotal" value={posMoney(subtotal)} />
          {couponDiscount > 0 && <SummaryRow label="Coupon discount" value={`-${posMoney(couponDiscount)}`} discounted />}
          {shippingCharge > 0 && <SummaryRow label="Delivery" value={posMoney(shippingCharge)} />}
          <label className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-slate-600">Manual discount</span>
            <input type="number" min={0} step="0.01" className={`${numericInput} w-28 rounded-lg px-3 py-2 text-sm`} value={discount} onChange={(event) => onDiscountChange(event.target.value)} />
          </label>
        </div>
        <div className="flex items-end justify-between gap-3">
          <span className="text-sm font-bold uppercase tracking-[0.06em] text-slate-600">Total</span>
          <span className="text-2xl font-bold tracking-[-0.035em] text-slate-950">{posMoney(total)}</span>
        </div>
        <label className="block">
          <span className={fieldLabel}>Paid amount</span>
          <input type="number" min={0} step="0.01" className={`${numericInput} w-full rounded-xl px-4 py-3 text-base font-bold text-slate-950`} value={paidAmount} onChange={(event) => onPaidAmountChange(event.target.value)} />
        </label>
        <label className="block">
          <span className={fieldLabel}>Payment method</span>
          <select
            value={paymentMethod}
            onChange={(event) => onPaymentMethodChange(event.target.value as PosPaymentMethod)}
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-900 outline-none transition focus:border-[#ff625c] focus:ring-2 focus:ring-[#ff625c]/10"
          >
            <option value="CASH_ON_DELIVERY">Cash / COD</option>
            <option value="SSL_COMMERZ">SSLCommerz / Online</option>
          </select>
        </label>
        <div className="border-t border-slate-100 pt-4">
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Amount due</p>
          <p className={`mt-1 text-2xl font-extrabold tracking-[-0.035em] ${amountDue > 0 ? "text-red-600" : "text-emerald-600"}`}>{posMoney(amountDue)}</p>
        </div>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <button
          type="submit"
          disabled={submitting || updating}
          className="w-full cursor-pointer rounded-xl bg-[#ff625c] px-4 py-3.5 text-sm font-bold text-white transition hover:bg-[#f4534d] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Creating order..." : updating ? "Updating totals..." : "Submit order"}
        </button>
      </div>
    </aside>
  );
}

function SummaryRow({ label, value, discounted }: { label: string; value: string; discounted?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm font-medium text-slate-600">{label}</span>
      <span className={`text-sm font-bold ${discounted ? "text-emerald-600" : "text-slate-950"}`}>{value}</span>
    </div>
  );
}
