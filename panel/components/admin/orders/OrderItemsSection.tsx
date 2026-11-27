import Image from "next/image";
import { Package } from "lucide-react";
import { formatMoney, shortId, type OrderItem } from "./orderUi";
import { ItemCard, SectionShell } from "./OrderDetailsScaffold";
export default function OrderItemsSection({ items }: { items: OrderItem[] }) {
  return (
    <SectionShell
      icon={<Package size={18} />}
      title="Order items"
      description="Product snapshot, quantities, and pricing captured at checkout."
      action={
        <span className="inline-flex items-center rounded-full border border-gray-200 bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-600">
          {items.length} line items
        </span>
      }
    >
      <div className="p-5">
        {items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-secondary/15 bg-secondary/[0.03] px-4 py-10 text-center text-sm text-gray-500">
            No items found for this order.
          </div>
        ) : (
          <>
            <div className="grid gap-3 md:hidden">
              {items.map((item) => (
                <ItemCard key={item.id} item={item} />
              ))}
            </div>
            <div className="hidden overflow-x-auto rounded-2xl border border-gray-200 md:block">
              <table className="min-w-[820px] w-full text-left text-sm">
                <thead className="border-b border-gray-200 bg-white text-xs font-bold uppercase tracking-wide text-gray-500">
                  <tr>
                    {["Product", "SKU / Variant", "Qty", "Unit price", "Subtotal"].map((h, i) => (
                      <th key={h} className={`px-4 py-3 ${i === 2 ? "text-center" : i > 2 ? "text-right" : ""}`}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id} className="border-b border-gray-200 last:border-b-0">
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-secondary/10 bg-secondary/[0.03]">
                            {item.image ? (
                              <Image
                                src={item.image}
                                alt={item.productName}
                                fill
                                sizes="56px"
                                unoptimized
                                className="object-cover"
                              />
                            ) : (
                              <Package size={18} className="text-secondary" />
                            )}
                          </div>
                          <div>
                            <p className="font-semibold text-gray-950">{item.productName}</p>
                            <p className="mt-1 text-xs text-gray-500">#{shortId(item.id)}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-600">
                        <p className="font-semibold text-gray-900">{item.sku || "-"}</p>
                        <p className="mt-1 text-xs text-gray-500">{item.variantName || "Default variant"}</p>
                      </td>
                      <td className="px-4 py-4 text-center font-semibold text-gray-900">{item.quantity}</td>
                      <td className="px-4 py-4 text-right font-semibold text-gray-900">
                        {formatMoney(item.unitPrice)}
                      </td>
                      <td className="px-4 py-4 text-right font-semibold text-gray-900">
                        {formatMoney(item.totalPrice)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </SectionShell>
  );
}
