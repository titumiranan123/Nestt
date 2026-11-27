import { Activity, CircleCheck, CircleX, UserRound } from "lucide-react";
import type { AuditLogPage } from "@/lib/api/admin-tools";

export function AuditStats({ stats }: { stats?: AuditLogPage["stats"] }) {
  const cards = [{ title: "Total events", value: stats?.total ?? 0, icon: Activity }, { title: "Unique actors", value: stats?.actors ?? 0, icon: UserRound }, { title: "Successful", value: stats?.successful ?? 0, icon: CircleCheck }, { title: "Failed events", value: stats?.failed ?? 0, icon: CircleX }];
  return <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{cards.map(({ title, value, icon: Icon }) => <article key={title} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{title}</p><span className="grid size-9 place-items-center rounded-lg bg-brand-soft text-brand"><Icon size={17}/></span></div><p className="mt-2 text-2xl font-bold text-gray-950">{value}</p></article>)}</section>;
}
