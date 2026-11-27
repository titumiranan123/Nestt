"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import type { DemoNotification } from "@/lib/admin-tools-demo";
import { notificationApi } from "@/lib/api/admin-tools";
import { getErrorMessage } from "@/lib/api/errors";
import { confirmAdminAction, showAdminNotice } from "@/lib/admin-swal";
import { NotificationFilters } from "@/components/admin/tools/NotificationFilters";
import { NotificationHero } from "@/components/admin/tools/NotificationHero";
import { TablePagination } from "@/components/admin/shared/TablePagination";
import { NotificationSummaryCards } from "@/components/admin/tools/NotificationSummaryCards";
import { NotificationTimeline } from "@/components/admin/tools/NotificationTimeline";

type NotificationFilter = "all" | "unread" | "read";
const pageSize = 6;

export function NotificationsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const queryKey = ["admin", "notifications"];
  const [filter, setFilter] = useState<NotificationFilter>("all");
  const [page, setPage] = useState(1);
  const params = { page, limit: pageSize, filter };
  const notifications = useQuery({ queryKey: [...queryKey, params], queryFn: ({ signal }) => notificationApi.list(params, signal), refetchInterval: 30000, refetchOnWindowFocus: true });
  const unreadCount = notifications.data?.unread ?? 0;
  const total = notifications.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const visible = notifications.data?.items ?? [];

  const markAllRead = async () => {
    if (!unreadCount || !await confirmAdminAction("Mark all notifications as read?", "Unread notifications will be marked as read.")) return;
    try { await notificationApi.readAll(); setPage(1); await queryClient.invalidateQueries({ queryKey }); void showAdminNotice("Inbox updated", "All notifications are marked as read.", "success"); }
    catch (error) { void showAdminNotice("Inbox could not be updated", getErrorMessage(error), "error"); }
  };
  const openNotification = async (item: DemoNotification) => {
    if (!item.isRead) {
      try { await notificationApi.read(item.id); if (filter === "unread" && visible.length === 1 && page > 1) setPage(page - 1); await queryClient.invalidateQueries({ queryKey }); }
      catch (error) { void showAdminNotice("Notification could not be updated", getErrorMessage(error), "error"); }
    }
    if (item.target && /^\/admin(?:\/|$)/.test(item.target)) router.push(item.target);
    else void showAdminNotice(item.title, item.body, "info");
  };

  return <div className="animate-fade-up space-y-5">
    {notifications.isError && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{getErrorMessage(notifications.error)} <button onClick={() => void notifications.refetch()} className="ml-2 font-semibold underline">Retry</button></div>}
    <NotificationHero unreadCount={unreadCount} onMarkAllRead={() => void markAllRead()}/>
    <NotificationSummaryCards unreadCount={unreadCount} total={notifications.data?.allTotal ?? 0}/>
    <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <NotificationFilters filter={filter} count={total} pageCount={pageCount} page={page} onFilter={(value) => { setFilter(value); setPage(1); }} onPage={setPage}/>
      {notifications.isPending ? <p className="p-6 text-sm text-gray-500">Loading notifications...</p> : <NotificationTimeline items={visible} onOpen={openNotification}/>}
      <TablePagination total={total} page={page} pageSize={pageSize} pageCount={pageCount} itemLabel="notifications" onPage={setPage} hideWhenSinglePage/>
    </section>
    <p className="text-xs text-gray-500">Notifications are loaded from your admin inbox.</p>
  </div>;
}
