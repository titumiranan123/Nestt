import { AdminSkeletonBlock as Block } from '@/components/admin/shared/AdminLoadingSkeleton';

export function DeliveryLoadingSkeleton() {
  return <section role="status" aria-label="Loading delivery and location management" aria-busy="true" className="space-y-4">
    <span className="sr-only">Loading delivery and location management</span>
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gray-100 bg-white p-5"><div className="w-full max-w-xl"><Block className="h-3 w-32"/><Block className="mt-3 h-7 w-64 max-w-full"/><Block className="mt-3 h-4 w-full max-w-md"/></div><div className="flex gap-2"><Block className="h-10 w-24 rounded-xl"/><Block className="h-10 w-28 rounded-xl"/></div></div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <div key={i} className="rounded-2xl border border-gray-100 bg-white p-4"><Block className="size-9 rounded-lg"/><Block className="mt-3 h-3 w-24"/><Block className="mt-3 h-6 w-14"/></div>)}</div>
    <div className="grid gap-4 xl:grid-cols-2">{Array.from({ length: 2 }, (_, i) => <div key={i} className="rounded-2xl border border-gray-100 bg-white p-5"><Block className="h-5 w-36"/><Block className="mt-4 h-4 w-48 max-w-full"/><div className="mt-5 grid grid-cols-2 gap-3">{Array.from({length:4},(_, j) => <Block key={j} className="h-12 w-full rounded-lg"/>)}</div></div>)}</div>
    <div className="grid gap-4 xl:grid-cols-[minmax(0,540px)_minmax(0,1fr)]"><div className="rounded-2xl border border-gray-100 bg-white p-5"><Block className="h-5 w-40"/><div className="mt-5 grid grid-cols-2 gap-3">{Array.from({length:6},(_,i)=><Block key={i} className="h-11 w-full rounded-lg"/>)}</div></div><div className="rounded-2xl border border-gray-100 bg-white p-5"><Block className="h-5 w-36"/><Block className="mt-4 h-10 w-full rounded-lg"/>{Array.from({length:5},(_,i)=><div key={i} className="mt-4 flex gap-3"><Block className="h-4 w-1/3"/><Block className="h-4 w-1/4"/><Block className="h-4 w-1/5"/></div>)}</div></div>
  </section>;
}
