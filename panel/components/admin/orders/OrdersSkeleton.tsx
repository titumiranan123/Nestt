import { AdminSkeletonBlock } from "@/components/admin/shared/AdminLoadingSkeleton";

export function OrderStatValueSkeleton() {
  return <AdminSkeletonBlock className="mt-2 h-8 w-24 max-w-full" />;
}

export function OrdersTableCountSkeleton() {
  return (
    <>
      <span role="status" className="sr-only">Loading orders…</span>
      <AdminSkeletonBlock className="h-6 w-20 rounded-full" />
    </>
  );
}

export function OrdersTableRowsSkeleton({ canDownload }: { canDownload: boolean }) {
  return Array.from({ length: 5 }, (_, index) => (
    <tr key={index} aria-hidden="true">
      <td className="py-4"><AdminSkeletonBlock className="h-3 w-20" /></td>
      <td className="space-y-2 py-4">
        <AdminSkeletonBlock className="h-3.5 w-24" />
        <AdminSkeletonBlock className="h-3 w-20" />
      </td>
      <td className="space-y-2 py-4">
        <AdminSkeletonBlock className="h-3.5 w-16" />
        <AdminSkeletonBlock className="h-3 w-12" />
      </td>
      <td className="py-4"><AdminSkeletonBlock className="mx-auto h-5 w-16" /></td>
      <td className="space-y-2 py-4">
        <AdminSkeletonBlock className="mx-auto h-5 w-14" />
        <AdminSkeletonBlock className="mx-auto h-3 w-12" />
      </td>
      <td className="space-y-2 py-4">
        <AdminSkeletonBlock className="mx-auto h-5 w-16 rounded-full" />
        <AdminSkeletonBlock className="mx-auto h-3 w-20" />
      </td>
      <td className="space-y-2 py-4">
        <AdminSkeletonBlock className="h-3 w-20" />
        <AdminSkeletonBlock className="h-3 w-14" />
      </td>
      <td className="py-4">
        <div className="flex items-center justify-center gap-2">
          {Array.from({ length: canDownload ? 5 : 4 }, (_, action) => (
            <AdminSkeletonBlock key={action} className="size-9 shrink-0 rounded-lg" />
          ))}
        </div>
      </td>
    </tr>
  ));
}

export function OrderActionSkeleton() {
  return (
    <div className="space-y-4">
      <span role="status" className="sr-only">Loading order…</span>
      <AdminSkeletonBlock className="h-5 w-2/5" />
      <AdminSkeletonBlock className="h-10 w-full rounded-lg" />
      <AdminSkeletonBlock className="h-24 w-full rounded-lg" />
    </div>
  );
}
