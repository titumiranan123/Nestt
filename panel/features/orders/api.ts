import { apiClient, apiDownload } from "@/lib/api/client";
import type { DeliveryDivision } from "@/features/delivery/api";
import type { AdminOrderInput, AdminOrderQuote, AdminOrderQuoteInput, CourierInput, EditOrderInput, OfflineOrderFilters, OfflineOrderInput, OrderFilters, OrderPage, OrderRecord, PaymentActionStatus, PosProduct, RemarkInput, ReturnActionStatus, StatusInput, VendorOrderInput } from "./types";

const json = (body: unknown) => ({ method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
const offlineOrdersPath = "/admin/orders/offline";

function filtersQuery(filters: Omit<OrderFilters, "page" | "pageSize">) {
  const params = new URLSearchParams();
  if (filters.status) params.set("status", filters.status);
  if (filters.paymentStatus) params.set("paymentStatus", filters.paymentStatus);
  if (filters.search) params.set("search", filters.search);
  if (filters.orderSource) params.set("orderSource", filters.orderSource);
  return params;
}

function listOrders(path: string, filters: OrderFilters, signal?: AbortSignal) {
  const params = filtersQuery(filters);
  params.set("page", String(filters.page));
  params.set("pageSize", String(filters.pageSize));
  return apiClient<OrderPage>(`${path}?${params}`, { signal });
}

function exportOrders(path: string, filters: Omit<OrderFilters, "page" | "pageSize">, from: string, to: string) {
  const params = filtersQuery(filters);
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  return apiDownload(`${path}/export?${params}`);
}

export const ordersApi = {
  list: (filters: OrderFilters, signal?: AbortSignal) => listOrders("/admin/orders", filters, signal),
  get: (id: string, signal?: AbortSignal) => apiClient<OrderRecord>(`/admin/orders/${id}`, { signal }),
  create: (input: AdminOrderInput) => apiClient<OrderRecord>("/admin/orders", json(input)),
  quote: (input: AdminOrderQuoteInput, signal?: AbortSignal) => apiClient<AdminOrderQuote>("/admin/orders/quote", { ...json(input), signal }),
  updateStatus: (id: string, input: StatusInput) => apiClient<OrderRecord>(`/admin/orders/${id}/status`, { ...json(input), method: "PATCH" }),
  updatePayment: (id: string, status: PaymentActionStatus, reference?: string) => apiClient(`/admin/orders/${id}/payment`, { ...json({ status, reference }), method: "PATCH" }),
  addRemark: (id: string, input: RemarkInput) => apiClient(`/admin/orders/${id}/remarks`, json(input)),
  updateReturn: (returnId: string, status: ReturnActionStatus, note?: string) => apiClient(`/admin/orders/returns/${returnId}`, { ...json({ status, note }), method: "PATCH" }),
  edit: (id: string, input: EditOrderInput) => apiClient<OrderRecord>(`/admin/orders/${id}`, { ...json(input), method: "PATCH" }),
  courier: (id: string, input: CourierInput) => apiClient<OrderRecord>(`/admin/orders/${id}/courier`, { ...json(input), method: "PATCH" }),
  remove: (id: string) => apiClient<void>(`/admin/orders/${id}`, { method: "DELETE" }),
  invoice: (id: string) => apiDownload(`/admin/orders/${id}/invoice`, "application/pdf"),
  vendor: (id: string, input: VendorOrderInput) => apiClient<{ sent: boolean }>(`/admin/orders/${id}/vendor-email`, json(input)),
  export: (filters: Omit<OrderFilters, "page" | "pageSize">, from: string, to: string) =>
    exportOrders("/admin/orders", filters, from, to),
};

export const offlineOrdersApi = {
  list: (filters: OfflineOrderFilters, signal?: AbortSignal) => listOrders(offlineOrdersPath, filters, signal),
  create: (input: OfflineOrderInput) => apiClient<OrderRecord>(offlineOrdersPath, json(input)),
  quote: (input: AdminOrderQuoteInput, signal?: AbortSignal) =>
    apiClient<AdminOrderQuote>(`${offlineOrdersPath}/quote`, { ...json(input), signal }),
  products: (search: string, signal?: AbortSignal) =>
    apiClient<PosProduct[]>(`${offlineOrdersPath}/products?${new URLSearchParams({ search })}`, { signal }),
  areas: (signal?: AbortSignal) => apiClient<DeliveryDivision[]>(`${offlineOrdersPath}/delivery-areas`, { signal }),
  export: (filters: Omit<OfflineOrderFilters, "page" | "pageSize">, from: string, to: string) =>
    exportOrders(offlineOrdersPath, filters, from, to),
};
