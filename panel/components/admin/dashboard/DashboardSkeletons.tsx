import { AdminSkeletonBlock } from "@/components/admin/shared/AdminLoadingSkeleton";

export function DashboardKpiValueSkeleton() {
  return (
    <>
      <AdminSkeletonBlock className="mt-1 h-7 w-24 max-w-full sm:h-8 2xl:h-7" />
      <AdminSkeletonBlock className="mt-2 h-3 w-32 max-w-full" />
    </>
  );
}

export function RevenueChartSkeleton({ gridLineCount }: { gridLineCount: number }) {
  return (
    <div className="flex h-full flex-col justify-between py-4">
      <span role="status" className="sr-only">Loading revenue overview…</span>
      <div className="flex h-[180px] flex-col justify-between">
        {Array.from({ length: gridLineCount }, (_, index) => (
          <div key={index} className="flex items-center gap-4">
            <AdminSkeletonBlock className="h-3 w-10 shrink-0" />
            <div aria-hidden="true" className="h-px flex-1 bg-gray-100" />
          </div>
        ))}
      </div>
      <div className="ml-14 flex justify-between gap-3">
        {Array.from({ length: 5 }, (_, index) => (
          <AdminSkeletonBlock key={index} className="h-3 w-12" />
        ))}
      </div>
    </div>
  );
}

export function InventoryAlertCountSkeleton() {
  return <AdminSkeletonBlock className="size-8 shrink-0 rounded-lg" />;
}

export function InventoryAlertsSkeleton() {
  return (
    <>
      <span role="status" className="sr-only">Loading inventory alerts…</span>
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="flex items-center gap-3 border-b border-gray-100 py-3 last:border-0">
          <AdminSkeletonBlock className="size-10 shrink-0 rounded-lg" />
          <div className="min-w-0 flex-1 space-y-2">
            <AdminSkeletonBlock className="h-3 w-32 max-w-full" />
            <AdminSkeletonBlock className="h-2.5 w-20 max-w-full" />
          </div>
          <AdminSkeletonBlock className="h-3 w-10 shrink-0" />
        </div>
      ))}
    </>
  );
}

export function RecentOrdersRowsSkeleton() {
  return Array.from({ length: 4 }, (_, index) => (
    <tr key={index} aria-hidden="true">
      <td className="px-5 py-4"><AdminSkeletonBlock className="h-3 w-16" /></td>
      <td className="px-4 py-4">
        <div className="flex items-center gap-2.5">
          <AdminSkeletonBlock className="size-8 shrink-0 rounded-full" />
          <AdminSkeletonBlock className="h-3 w-24" />
        </div>
      </td>
      <td className="px-4 py-4"><AdminSkeletonBlock className="h-3 w-16" /></td>
      <td className="px-4 py-4"><AdminSkeletonBlock className="h-3 w-12" /></td>
      <td className="px-4 py-4"><AdminSkeletonBlock className="h-3 w-12" /></td>
      <td className="px-4 py-4"><AdminSkeletonBlock className="h-5 w-16 rounded-full" /></td>
      <td className="px-3 py-4"><AdminSkeletonBlock className="size-3" /></td>
    </tr>
  ));
}
