import { orderSurface } from "./orderUi";
import { OrderStatValueSkeleton } from "./OrdersSkeleton";

export function OrderStatsGrid({ stats, isLoading }: { stats: Array<[string, string]>; isLoading: boolean }) {
  return (
    <section aria-label="Order metrics" className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {stats.map(([label, value]) => (
        <article className={`${orderSurface} min-w-0 p-5`} key={label}>
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</p>
          {isLoading ? <OrderStatValueSkeleton /> : (
            <p className="mt-2 text-2xl font-bold text-gray-950 tabular-nums wrap-anywhere">{value}</p>
          )}
        </article>
      ))}
    </section>
  );
}
