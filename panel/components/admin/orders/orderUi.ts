import type { OrderRecord, OrderStatus, PaymentStatus } from "@/features/orders/types";
export type { OrderItem } from "@/features/orders/types";
export type OrderDetails = OrderRecord;

export const orderSurface = "rounded-xl border border-gray-200 bg-white shadow-sm";
const orderButtonBase = "inline-flex cursor-pointer items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-700 transition hover:border-gray-300 hover:bg-secondary/5 disabled:cursor-not-allowed disabled:opacity-60";
export const orderButton = `${orderButtonBase} min-h-9 gap-2 px-4 py-2 text-sm font-semibold`;
export const orderIconButton = `${orderButtonBase} size-9 shrink-0 p-0 hover:text-secondary [&>svg]:shrink-0`;
export const orderPrimary = "inline-flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-lg bg-secondary px-4 py-2 text-sm font-semibold text-white shadow-sm transition enabled:hover:bg-secondary/90 disabled:cursor-not-allowed disabled:opacity-60";
export const orderField = "w-full min-w-0 rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-base text-gray-900 outline-none focus:border-secondary focus:ring-2 focus:ring-secondary/15 disabled:opacity-50 sm:text-sm";
export const orderLabel = "block space-y-2 text-sm font-semibold text-gray-700";

const currency = new Intl.NumberFormat("en-BD", { style: "currency", currency: "BDT", maximumFractionDigits: 2 });
const dateTime = new Intl.DateTimeFormat("en-BD", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" });
const date = new Intl.DateTimeFormat("en-BD", { dateStyle: "medium", timeZone: "Asia/Dhaka" });
const time = new Intl.DateTimeFormat("en-BD", { timeStyle: "short", timeZone: "Asia/Dhaka" });

export const formatMoney = (value: string | number | null | undefined) => currency.format(Number(value ?? 0));
export const formatDateTime = (value?: string | null) => value ? dateTime.format(new Date(value)) : "—";
export const formatDate = (value: string) => date.format(new Date(value));
export const formatTime = (value: string) => time.format(new Date(value));
export const shortId = (value?: string | null) => value?.slice(0, 8) ?? "—";
export const readable = (value?: string | null) => value?.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase()) || "—";
export const statusLabel = readable;
export const paymentLabel = readable;
export const sourceLabel = (value?: string | null) => value === "POS" ? "POS" : readable(value);
export const paymentMethodLabel = (value?: string | null) => value === "SSL_COMMERZ" ? "SSLCommerz" : readable(value);

export const transitions: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"], CONFIRMED: ["PROCESSING", "CANCELLED"], PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"], DELIVERED: ["RETURNED"], CANCELLED: [], RETURNED: [],
};
export const workflow: OrderStatus[] = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"];
export const orderStatuses: OrderStatus[] = [...workflow, "CANCELLED", "RETURNED"];
export const paymentStatuses: PaymentStatus[] = ["UNPAID", "PENDING", "PAID", "FAILED", "PARTIALLY_REFUNDED", "REFUNDED"];

export function gatewayManaged(order: OrderRecord) {
  return order.orderSource === "ONLINE" && order.payment?.method === "SSL_COMMERZ" && !!order.orderPhoneVerifiedAt;
}

export function allowedStatuses(order: OrderRecord) {
  if (order.orderSource === "ONLINE" && order.payment?.method === "SSL_COMMERZ" && order.paymentStatus === "PENDING") return [];
  return transitions[order.status].filter((status) => status !== "CANCELLED" || (order.paymentStatus !== "PAID" && !Number(order.metadata?.posPaidAmount ?? 0)));
}

export function badgeClassForStatus(status?: string | null) {
  if (status === "DELIVERED") return "border-emerald-100 bg-emerald-50 text-emerald-700";
  if (status === "CANCELLED") return "border-red-100 bg-red-50 text-red-700";
  if (status === "PROCESSING") return "border-amber-100 bg-amber-50 text-amber-700";
  if (status === "SHIPPED") return "border-violet-100 bg-violet-50 text-violet-700";
  return "border-blue-100 bg-blue-50 text-blue-700";
}

export function badgeClassForPayment(status?: string | null) {
  if (status === "PAID") return "border-green-100 bg-green-50 text-green-700";
  if (status === "FAILED" || status === "REFUNDED") return "border-red-100 bg-red-50 text-red-700";
  return "border-amber-100 bg-amber-50 text-amber-700";
}

export const badgeClassForSource = (source?: string | null) => source === "POS"
  ? "border-violet-100 bg-violet-50 text-violet-700" : "border-gray-200 bg-gray-50 text-gray-600";
