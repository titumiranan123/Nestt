"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { DemoAuditLog } from "@/lib/admin-operations-demo";
import { auditLogApi } from "@/lib/api/admin-tools";
import { getErrorMessage } from "@/lib/api/errors";
import { AuditFilters } from "@/components/admin/administration/AuditFilters";
import { AuditHeader } from "@/components/admin/administration/AuditHeader";
import { AuditLogDrawer } from "@/components/admin/administration/AuditLogDrawer";
import { AuditLogTable } from "@/components/admin/administration/AuditLogTable";
import { TablePagination } from "@/components/admin/shared/TablePagination";
import { AuditStats } from "@/components/admin/administration/AuditStats";

export function AuditLogsManager() {
  const [search, setSearch] = useState("");
  const [actor, setActor] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<DemoAuditLog | null>(null);
  const pageSize = 20;
  const params = { page, limit: pageSize, search, actor, status };
  const logsQuery = useQuery({ queryKey: ["admin", "audit-logs", params], queryFn: ({ signal }) => auditLogApi.list(params, signal) });
  const visible = logsQuery.data?.items ?? [];
  const total = logsQuery.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const reset = () => { setSearch(""); setActor("ALL"); setStatus("ALL"); setPage(1); };
  return <div className="animate-fade-up space-y-5"><AuditHeader/>{logsQuery.isError && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{getErrorMessage(logsQuery.error)} <button onClick={() => void logsQuery.refetch()} className="ml-2 font-semibold underline">Retry</button></div>}<AuditStats stats={logsQuery.data?.stats}/><AuditFilters search={search} actor={actor} status={status} onSearch={(value) => { setSearch(value); setPage(1); }} onActor={(value) => { setActor(value); setPage(1); }} onStatus={(value) => { setStatus(value); setPage(1); }} onReset={reset}/><section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"><div className="border-b border-gray-200 px-4 py-3"><h2 className="text-sm font-bold text-gray-900">Activity history</h2><p className="mt-1 text-xs text-gray-500">Recorded staff, customer, and system events.</p></div>{logsQuery.isPending ? <p className="p-6 text-sm text-gray-500">Loading audit events...</p> : <AuditLogTable logs={visible} onView={setSelected}/>}<TablePagination total={total} page={page} pageSize={pageSize} pageCount={pages} itemLabel="events" onPage={setPage}/></section><AuditLogDrawer log={selected} onClose={() => setSelected(null)}/></div>;
}
