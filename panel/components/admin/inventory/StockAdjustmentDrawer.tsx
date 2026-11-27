"use client";

import { useState } from "react";
import AdminDrawer from "@/components/admin/AdminDrawer";
import { StockAdjustmentForm } from "@/components/admin/inventory/StockAdjustmentForm";
import type { InventoryItem } from "@/features/inventory/types";

export function StockAdjustmentDrawer({ item, onClose }: { item: InventoryItem | null; onClose: () => void }) {
  const [pending, setPending] = useState(false);
  return <AdminDrawer open={Boolean(item)} title="Update stock" description="Record a stock movement for this variant." onClose={() => { if (!pending) onClose(); }}>
    {item && <><div className="mx-5 mt-5 rounded-xl bg-brand-soft p-4 text-sm"><strong>{item.product}</strong><p className="mt-1 text-xs text-gray-600">{item.variant} · {item.sku} · Available: {item.available} units</p></div><StockAdjustmentForm key={item.id} items={[item]} loading={false} onPendingChange={setPending} onSuccess={onClose} /></>}
  </AdminDrawer>;
}
