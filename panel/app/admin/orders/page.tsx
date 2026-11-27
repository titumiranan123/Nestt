"use client";

import { useQuery } from "@tanstack/react-query";
import { useDeferredValue, useState } from "react";
import { OrderCommunication } from "@/components/admin/orders/OrderCommunication";
import { OrderCreateDrawer } from "@/components/admin/orders/OrderCreateDrawer";
import { OrderDialog } from "@/components/admin/orders/OrderDialog";
import { OrderExportDialog } from "@/components/admin/orders/OrderExportDialog";
import { OrderFulfillment } from "@/components/admin/orders/OrderFulfillment";
import { OrderStatsGrid } from "@/components/admin/orders/OrderStatsGrid";
import { OrdersFilters } from "@/components/admin/orders/OrdersFilters";
import { OrdersHeader } from "@/components/admin/orders/OrdersHeader";
import { OrderActionSkeleton } from "@/components/admin/orders/OrdersSkeleton";
import { OrdersTable } from "@/components/admin/orders/OrdersTable";
import { formatMoney, orderButton } from "@/components/admin/orders/orderUi";
import { TablePagination } from "@/components/admin/shared/TablePagination";
import { orderQueries } from "@/features/orders/hooks";
import type { OrderStatus, PaymentStatus } from "@/features/orders/types";
import { usePermission } from "@/hooks/use-permission";
import { getErrorMessage } from "@/lib/api/errors";

type OrderView = { id: string; kind: "remark" | "fulfillment" };

export default function OrdersPage() {
  const canCreate = usePermission("orders:create");
  const canExport = usePermission("orders:export");
  const canDownload = usePermission("orders:download");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [payment, setPayment] = useState("");
  const [page, setPage] = useState(1);
  const [create, setCreate] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [view, setView] = useState<OrderView>();
  const searchTerm = useDeferredValue(search.trim());
  const filters = {
    search: searchTerm || undefined,
    status: status ? (status as OrderStatus) : undefined,
    paymentStatus: payment ? (payment as PaymentStatus) : undefined,
  };
  const orders = useQuery(orderQueries.list({ ...filters, page, pageSize: 20 }));
  const summary = orders.data?.summary;
  const stats: Array<[string, string]> = [
    ["Total orders", summary?.total.toLocaleString("en-BD") ?? "—"],
    ["Processing", summary?.processing.toLocaleString("en-BD") ?? "—"],
    ["Payment pending", summary?.paymentPending.toLocaleString("en-BD") ?? "—"],
    ["Paid revenue", summary ? formatMoney(summary.paidRevenue) : "—"],
  ];

  return (
    <>
      <OrdersHeader
        onExport={canExport ? () => setExporting(true) : undefined}
        onCreate={canCreate ? () => setCreate(true) : undefined}
      />
      <OrderStatsGrid stats={stats} isLoading={orders.isPending} />
      <OrdersFilters
        search={search}
        status={status}
        payment={payment}
        onSearch={(value) => {
          setSearch(value);
          setPage(1);
        }}
        onStatus={(value) => {
          setStatus(value);
          setPage(1);
        }}
        onPayment={(value) => {
          setPayment(value);
          setPage(1);
        }}
      />
      {orders.error ? (
        <section role="alert" className="rounded-2xl border border-red-200 bg-white p-8 text-center">
          <h2 className="text-lg font-semibold">Failed to load orders.</h2>
          <p className="mt-2 text-sm text-gray-600">{getErrorMessage(orders.error)}</p>
          <button type="button" className={`mt-3 ${orderButton}`} onClick={() => void orders.refetch()}>
            Try again
          </button>
        </section>
      ) : (
        <OrdersTable
          orders={orders.data?.items ?? []}
          total={orders.data?.total ?? 0}
          isLoading={orders.isPending}
          canDownload={canDownload}
          onRemark={(order) => setView({ id: order.id, kind: "remark" })}
          onFulfillment={(order) => setView({ id: order.id, kind: "fulfillment" })}
        >
          {orders.data && (
            <div className="[&_nav]:flex-wrap">
              <TablePagination
                total={orders.data.total}
                page={orders.data.page}
                pageSize={orders.data.pageSize}
                pageCount={Math.max(1, Math.ceil(orders.data.total / orders.data.pageSize))}
                itemLabel="orders"
                onPage={setPage}
              />
            </div>
          )}
        </OrdersTable>
      )}
      {exporting && <OrderExportDialog filters={filters} onClose={() => setExporting(false)} />}
      {view && (
        <OrderActionDrawer key={`${view.kind}-${view.id}`} view={view} onClose={() => setView(undefined)} />
      )}
      {create && (
        <OrderCreateDrawer
          open
          onClose={() => setCreate(false)}
          onCreated={() => setCreate(false)}
        />
      )}
    </>
  );
}

function OrderActionDrawer({ view, onClose }: { view: OrderView; onClose: () => void }) {
  const query = useQuery(orderQueries.detail(view.id));
  const canUpdate = usePermission("orders:update");
  if (query.data)
    return view.kind === "remark" ? (
      <OrderCommunication order={query.data} canUpdate={canUpdate} onClose={onClose} />
    ) : (
      <OrderFulfillment order={query.data} canUpdate={canUpdate} onClose={onClose} />
    );

  return (
    <OrderDialog
      open
      title={view.kind === "remark" ? "Order communication" : "Fulfillment control"}
      onClose={onClose}
    >
      <div className="p-6 text-sm text-gray-600">
        {query.error ? (
          <>
            <p role="alert">{getErrorMessage(query.error)}</p>
            <button type="button" className={`mt-3 ${orderButton}`} onClick={() => void query.refetch()}>
              Try again
            </button>
          </>
        ) : (
          <OrderActionSkeleton />
        )}
      </div>
    </OrderDialog>
  );
}
