"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { accountApi, AccountApiError, type PaymentOutcome } from "@/lib/account/api";
import { authHref } from "@/lib/account/auth-navigation";
import { money } from "@/lib/account/data";
import type { CustomerOrder } from "@/lib/account/types";
import { CheckoutResult } from "./CheckoutResult";
import { CheckoutInvoiceButton } from "./CheckoutInvoiceButton";
import { readPendingOrder, storePendingOrder } from "./checkout-session";
import { SiteLoadingSignal } from "@/components/shared/SiteProgress";

const pendingAction = "inline-flex min-h-11 items-center justify-center px-4 text-center text-sm font-semibold sm:text-base transition-colors disabled:cursor-not-allowed disabled:opacity-50 max-sm:w-full";
const pendingSecondary = `${pendingAction} border border-[#e7e5e0] enabled:hover:bg-[#f8f6f2] enabled:active:bg-[#eee9df]`;

function orderOutcome(order: CustomerOrder): PaymentOutcome {
  if (order.payment === "FAILED" && order.cancelReason !== "SSLCommerz payment cancelled") return "failed";
  if (order.status === "CANCELLED") return "cancelled";
  if (["PAID", "PARTIALLY_REFUNDED", "REFUNDED"].includes(order.payment) || order.cashOnDelivery) return "success";
  return "pending";
}

export function OrderConfirmation({ id, expected, addressSaveFailed }: { id: string; expected: PaymentOutcome; addressSaveFailed: boolean }) {
  const router = useRouter();
  const { removeOrderedItems } = useCart();
  const [order, setOrder] = useState<CustomerOrder>();
  const [failure, setFailure] = useState<number>();
  const [activeAction, setActiveAction] = useState<"check" | "resume">();
  const [notice, setNotice] = useState("");
  const outcome = order && orderOutcome(order);

  useEffect(() => {
    let active = true;
    accountApi.order(id).then((value) => { if (active) setOrder(value); }).catch((error) => {
      if (active) setFailure(error instanceof AccountApiError ? error.status : 500);
    });
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    if (!outcome || outcome === "pending") return;
    const pending = readPendingOrder();
    if (pending?.orderId !== id) return;
    if (outcome === "success") {
      try { removeOrderedItems(pending.items); } catch { /* The confirmed order remains available. */ }
    }
    storePendingOrder(null);
  }, [id, outcome, removeOrderedItems]);

  async function paymentAction(action: "check" | "resume") {
    if (activeAction) return;
    setActiveAction(action);
    setNotice("");
    try {
      if (action === "resume") {
        const result = await accountApi.startPayment(id);
        if (result.gatewayUrl) {
          window.location.assign(result.gatewayUrl);
          return;
        }
      } else {
        await accountApi.checkPayment(id);
      }
      const current = await accountApi.order(id);
      setOrder(current);
      const next = orderOutcome(current);
      if (next !== "pending") router.replace(`/checkout/${next}/${id}`);
      else setNotice("SSLCommerz has not confirmed the outcome yet.");
    } catch {
      setNotice("SSLCommerz is unavailable right now. Try again shortly.");
    } finally {
      setActiveAction(undefined);
    }
  }

  if (!order && !failure) return <SiteLoadingSignal />;

  if (!order) {
    return <main className="mx-auto max-w-lg px-4 py-20 text-center">
      <h1 className="text-[28px] leading-tight font-semibold sm:text-4xl lg:text-[40px]">
        {failure === 401 ? "Sign in to view your order" : failure === 404 ? "Order not found" :
          "Couldn’t load the order confirmation"}
      </h1>
      {failure && <Link className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-[#af3b17] underline hover:text-[#843213]"
        href={failure === 401 ? authHref("/login", `/checkout/${expected}/${id}`) : "/account/orders"}>
        {failure === 401 ? "Sign in" : "View your orders"}
      </Link>}
    </main>;
  }

  const invoice = { orderId: order.id, orderCode: order.code };
  if (outcome === "pending") {
    return <main className="mx-auto max-w-lg px-4 py-20">
      <section className="border border-[#e7e5e0] bg-white p-4 wrap-anywhere sm:p-6">
        <h1 className="text-[28px] leading-tight font-semibold sm:text-4xl lg:text-[40px]">{expected === "cancelled" ? "Payment cancellation pending" : "Payment outcome pending"}</h1>
        <p className="mt-2 text-base leading-6 text-[#666]">SSLCommerz is still confirming the outcome for order {order.code}.</p>
        <p className="mt-4 text-xl font-semibold">{money(order.total)}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" disabled={!!activeAction} onClick={() => void paymentAction("check")}
            className={`${pendingAction} bg-[#e55324] text-white enabled:hover:bg-[#ce451a] enabled:active:bg-[#b63a13]`}>
            {activeAction === "check" ? "Checking…" : "Check payment status"}
          </button>
          {expected !== "success" && <button type="button" disabled={!!activeAction} onClick={() => void paymentAction("resume")}
            className={pendingSecondary}>
            {activeAction === "resume" ? "Opening…" : "Continue to SSLCommerz"}
          </button>}
          {(expected === "failed" || expected === "cancelled") && <CheckoutInvoiceButton {...invoice}
            className={pendingSecondary} />}
        </div>
        {notice && <p role="status" className="mt-3 text-sm leading-6 text-[#666] sm:text-base">{notice}</p>}
        <Link href={`/account/orders/${order.id}`} className="mt-5 inline-flex min-h-11 items-center text-sm text-[#af3b17] underline hover:text-[#843213]">View order</Link>
      </section>
    </main>;
  }

  const summary = {
    items: order.items.map(({ id, name, variant, quantity, price, image }) => ({
      id, name, variant, quantity, image, lineTotal: quantity * price,
    })),
    delivery: order.shippingCharge,
    total: order.total,
  };
  if (outcome === "failed") return <CheckoutResult status="failed" summary={summary} invoice={invoice}
    orderHref={`/account/orders/${order.id}`} orderActionLabel="View my order" />;
  if (outcome === "cancelled") return <CheckoutResult status="cancelled" summary={summary} invoice={invoice}
    orderHref={`/account/orders/${order.id}`} orderActionLabel="View my order" />;
  return <CheckoutResult status="success" summary={summary} invoice={invoice} confirmation={{
    orderNumber: order.code,
    orderHref: `/account/orders/${order.id}`,
    paymentLabel: order.cashOnDelivery ? "Cash on Delivery" : order.method,
    payOnDelivery: order.cashOnDelivery && order.payment !== "PAID",
    addressSaveFailed,
  }} />;
}
