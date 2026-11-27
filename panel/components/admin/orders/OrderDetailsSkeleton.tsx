import { AdminSkeletonBlock } from "@/components/admin/shared/AdminLoadingSkeleton";

export function OrderDetailsSkeleton() {
  return (
    <div className="min-h-[calc(100vh-7rem)] rounded-2xl bg-gradient-to-b from-white/70 via-secondary/[0.04] to-secondary/[0.04] p-4 sm:p-5">
      <span role="status" className="sr-only">Loading order details…</span>
      <div className="mx-auto max-w-[1600px] space-y-5">
        <div className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white px-5 py-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 space-y-3">
            <AdminSkeletonBlock className="h-4 w-72 max-w-full rounded-full" />
            <AdminSkeletonBlock className="h-9 w-80 max-w-full rounded-full" />
            <AdminSkeletonBlock className="h-4 w-[32rem] max-w-full rounded-full" />
          </div>
          <div className="flex flex-wrap gap-3">
            {Array.from({ length: 4 }, (_, index) => (
              <AdminSkeletonBlock key={index} className="h-10 w-28 rounded-lg" />
            ))}
          </div>
        </div>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(340px,0.92fr)]">
          <div className="space-y-5">
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
              <div className="border-b border-gray-200 px-5 py-4">
                <AdminSkeletonBlock className="h-6 w-56 max-w-full rounded-full" />
                <AdminSkeletonBlock className="mt-3 h-8 w-[28rem] max-w-full rounded-full" />
              </div>
              <div className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-4">
                {Array.from({ length: 4 }, (_, index) => (
                  <AdminSkeletonBlock key={index} className="h-28 rounded-2xl" />
                ))}
              </div>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              <OrderDetailsSectionSkeleton className="h-80" />
              <OrderDetailsSectionSkeleton className="h-80" />
            </div>
            <OrderDetailsSectionSkeleton className="h-72" />
            <OrderDetailsSectionSkeleton className="h-80" />
          </div>

          <div className="space-y-5">
            <OrderDetailsSectionSkeleton className="h-72" />
            <OrderDetailsSectionSkeleton className="h-96" />
            <OrderDetailsSectionSkeleton className="h-80" />
          </div>
        </div>
      </div>
    </div>
  );
}

function OrderDetailsSectionSkeleton({ className }: { className: string }) {
  return (
    <div className={`rounded-xl border border-gray-200 bg-white p-5 shadow-sm ${className}`}>
      <AdminSkeletonBlock className="h-5 w-40 max-w-full" />
      <AdminSkeletonBlock className="mt-4 h-3 w-3/4" />
      <AdminSkeletonBlock className="mt-2 h-3 w-1/2" />
    </div>
  );
}
