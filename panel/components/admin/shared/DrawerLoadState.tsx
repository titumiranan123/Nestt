import { AdminSkeletonBlock } from "./AdminLoadingSkeleton";

export function DrawerLoadState({ label, error, onRetry }: { label: string; error?: string; onRetry: () => void }) {
  if (error) return <div role="alert" className="space-y-3 p-6"><p className="text-sm text-red-700">{error}</p><button type="button" onClick={onRetry} className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Retry</button></div>;
  return <div role="status" aria-label={label} aria-busy="true" className="space-y-6 p-6"><span className="sr-only">{label}</span>{Array.from({ length: 4 }, (_, index) => <div key={index} className="space-y-2"><AdminSkeletonBlock className="h-4 w-28"/><AdminSkeletonBlock className="h-11 w-full rounded-lg"/></div>)}</div>;
}
