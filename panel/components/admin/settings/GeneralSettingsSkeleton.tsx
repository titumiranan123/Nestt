import { AdminSkeletonBlock } from "@/components/admin/shared/AdminLoadingSkeleton";

export function GeneralSettingsSkeleton() {
  return (
    <div role="status" aria-label="Loading general settings" aria-busy="true">
      <span className="sr-only">Loading general settings</span>
      <div aria-hidden="true" className="flex gap-2 overflow-hidden border-b border-line bg-gray-50/80 p-2">
        {["w-36", "w-32", "w-36", "w-32", "w-32"].map((width, index) => <AdminSkeletonBlock key={index} className={`h-10 shrink-0 rounded-lg ${width}`} />)}
      </div>
      <div className="space-y-4 p-5">
        <div className="space-y-2"><AdminSkeletonBlock className="h-5 w-40" /><AdminSkeletonBlock className="h-4 w-72 max-w-full" /></div>
        <AdminSkeletonBlock className="h-72 w-full rounded-xl" />
      </div>
      <div className="flex justify-end border-t border-line bg-gray-50/60 px-5 py-4"><AdminSkeletonBlock className="h-10 w-32 rounded-xl" /></div>
    </div>
  );
}
