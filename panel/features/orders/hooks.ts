"use client";

import { queryOptions, useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { dashboardKeys } from "@/features/dashboard/keys";
import { inventoryKeys } from "@/features/inventory/keys";
import { productKeys } from "@/features/products/keys";
import { offlineOrdersApi, ordersApi } from "./api";
import type { AdminOrderQuoteInput, CourierInput, EditOrderInput, OfflineOrderFilters, OrderFilters, OrderRecord, PaymentActionStatus, RemarkInput, ReturnActionStatus, StatusInput, VendorOrderInput } from "./types";

const orderKeys = {
  all: ["admin", "orders"] as const,
  detail: (id: string) => ["admin", "orders", "detail", id] as const,
  list: (filters: OrderFilters) => ["admin", "orders", "list", filters] as const,
};

export const orderQueries = {
  list: (filters: OrderFilters) => queryOptions({ queryKey: orderKeys.list(filters), queryFn: ({ signal }) => ordersApi.list(filters, signal) }),
  detail: (id: string) => queryOptions({ queryKey: orderKeys.detail(id), queryFn: ({ signal }) => ordersApi.get(id, signal) }),
};

export const offlineOrderQueries = {
  list: (filters: OfflineOrderFilters) => queryOptions({
    queryKey: ["admin", "orders", "offline", "list", filters],
    queryFn: ({ signal }) => offlineOrdersApi.list(filters, signal),
  }),
  quote: (input: AdminOrderQuoteInput) => queryOptions({
    queryKey: ["admin", "orders", "offline", "quote", input],
    queryFn: ({ signal }) => offlineOrdersApi.quote(input, signal),
    retry: false,
    staleTime: 0,
    meta: { silent: true },
  }),
  products: (search: string) => queryOptions({
    queryKey: ["admin", "orders", "offline", "products", search],
    queryFn: ({ signal }) => offlineOrdersApi.products(search, signal),
    staleTime: 30_000,
    retry: false,
    meta: { silent: true },
  }),
  areas: queryOptions({
    queryKey: ["admin", "orders", "offline", "delivery-areas"],
    queryFn: ({ signal }) => offlineOrdersApi.areas(signal),
  }),
};

function refreshOrderData(client: QueryClient, stockChanged: boolean) {
  return Promise.all([
    client.invalidateQueries({ queryKey: orderKeys.all }),
    client.invalidateQueries({ queryKey: dashboardKeys.overview }),
    client.invalidateQueries({ queryKey: dashboardKeys.recentOrders }),
    ...(stockChanged ? [
      client.invalidateQueries({ queryKey: inventoryKeys.list }),
      client.invalidateQueries({ queryKey: productKeys.all }),
      client.invalidateQueries({ queryKey: dashboardKeys.inventoryAlerts }),
    ] : []),
  ]);
}

function useOrderCreation<Input>(createOrder: (input: Input) => Promise<OrderRecord>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: createOrder,
    meta: { successMessage: "Order created." },
    onSuccess: (order) => {
      client.setQueryData(orderKeys.detail(order.id), order);
      return refreshOrderData(client, true);
    },
  });
}

export function useCreateOrder() {
  return useOrderCreation(ordersApi.create);
}

export function useCreateOfflineOrder() {
  return useOrderCreation(offlineOrdersApi.create);
}

export function useOrderActions(id: string) {
  const client = useQueryClient();
  const queryKey = orderKeys.detail(id);
  const status = useMutation({
    mutationFn: (input: StatusInput) => ordersApi.updateStatus(id, input),
    onSuccess: (order) => {
      client.setQueryData(queryKey, order);
      return refreshOrderData(client, order.status === "CANCELLED");
    },
    meta: { successMessage: "Order status updated." },
  });
  const payment = useMutation({
    mutationFn: ({ status, reference }: { status: PaymentActionStatus; reference?: string }) => ordersApi.updatePayment(id, status, reference),
    onSuccess: () => refreshOrderData(client, false),
    meta: { successMessage: "Payment status updated." },
  });
  const remark = useMutation({
    mutationFn: (input: RemarkInput) => ordersApi.addRemark(id, input),
    onSuccess: () => client.invalidateQueries({ queryKey }),
    meta: { successMessage: "Remark saved." },
  });
  const orderReturn = useMutation({
    mutationFn: ({ returnId, status }: { returnId: string; status: ReturnActionStatus }) => ordersApi.updateReturn(returnId, status),
    onSuccess: () => client.invalidateQueries({ queryKey }),
    meta: { successMessage: "Return status updated." },
  });
  const courier = useMutation({
    mutationFn: (input: CourierInput) => ordersApi.courier(id, input),
    onSuccess: (order) => {
      client.setQueryData(queryKey, order);
      return refreshOrderData(client, false);
    },
    meta: { successMessage: "Courier details updated." },
  });
  const edit = useMutation({
    mutationFn: (input: EditOrderInput) => ordersApi.edit(id, input),
    onSuccess: (order, input) => {
      client.setQueryData(queryKey, order);
      return refreshOrderData(client, !!input.items);
    },
    meta: { successMessage: "Order saved." },
  });
  const remove = useMutation({
    mutationFn: () => ordersApi.remove(id),
    onSuccess: () => refreshOrderData(client, false),
    meta: { successMessage: "Order deleted." },
  });
  const vendor = useMutation({
    mutationFn: (input: VendorOrderInput) => ordersApi.vendor(id, input),
    onSuccess: () => client.invalidateQueries({ queryKey }),
    meta: { successMessage: "Order email sent to vendor." },
  });
  return { status, payment, remark, orderReturn, courier, edit, remove, vendor };
}
