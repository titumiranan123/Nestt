"use client";

import { useQuery } from "@tanstack/react-query";
import { MapPin, PackageSearch, Save, Trash2 } from "lucide-react";
import { useState } from "react";
import { deliveryQueries } from "@/features/delivery/hooks";
import { useOrderActions } from "@/features/orders/hooks";
import type { OrderAddress, OrderRecord } from "@/features/orders/types";
import { productQueries } from "@/features/products/hooks";
import { usePermission } from "@/hooks/use-permission";
import { getErrorMessage } from "@/lib/api/errors";
import { OrderDialog, OrderDialogFooter } from "./OrderDialog";
import { formatMoney, orderButton, orderField, orderLabel, orderPrimary, orderSurface } from "./orderUi";

const fields = [
  ["name", "Full name", 100],
  ["phone", "Phone", 20],
  ["region", "Division", 100],
  ["city", "District", 100],
  ["area", "Area", 100],
  ["address", "Street address", 500],
  ["postalCode", "Postal code", 20],
] as const;

function AddressFields({
  value,
  onChange,
  linkedArea = false,
}: {
  value: OrderAddress;
  onChange: (value: OrderAddress) => void;
  linkedArea?: boolean;
}) {
  return (
    <div className="mt-3 grid gap-3 sm:grid-cols-2">
      {fields.map(([key, label, limit]) => (
        <label key={key} className={`${orderLabel} ${key === "address" ? "sm:col-span-2" : ""}`}>
          {label}
          <input
            className={orderField}
            required={key !== "postalCode"}
            maxLength={limit}
            type={key === "phone" ? "tel" : "text"}
            readOnly={linkedArea && (key === "region" || key === "city" || key === "area")}
            value={value[key] ?? ""}
            onChange={(event) => onChange({ ...value, [key]: event.target.value })}
          />
        </label>
      ))}
    </div>
  );
}

export function OrderEditDrawer({ order, onClose }: { order: OrderRecord; onClose: () => void }) {
  const { edit } = useOrderActions(order.id);
  const canReadProducts = usePermission("products:read");
  const editableItems =
    ["UNPAID", "PENDING"].includes(order.paymentStatus) &&
    !order.payment?.transactions?.length &&
    !(order.orderSource === "ONLINE" && order.payment?.method === "SSL_COMMERZ") &&
    order.items.every((item) => item.variantId && item.stockReserved);
  const products = useQuery({ ...productQueries.list, enabled: editableItems && canReadProducts });
  const areas = useQuery(deliveryQueries.areas);
  const [shipping, setShipping] = useState<OrderAddress>({
    name: order.shippingName,
    phone: order.shippingPhone,
    region: order.shippingRegion,
    city: order.shippingCity,
    area: order.shippingArea,
    address: order.shippingAddress,
    postalCode: order.shippingPostalCode,
  });
  const [billing, setBilling] = useState<OrderAddress>({
    name: order.billingName || order.shippingName,
    phone: order.billingPhone || order.shippingPhone,
    region: order.billingRegion || order.shippingRegion,
    city: order.billingCity || order.shippingCity,
    area: order.billingArea || order.shippingArea,
    address: order.billingAddress || order.shippingAddress,
    postalCode: order.billingPostalCode,
  });
  const [same, setSame] = useState(order.billingSameAsShipping);
  const [version] = useState(order.version);
  const [thanaId, setThanaId] = useState(order.shippingThanaId ?? "");
  const [items, setItems] = useState(() =>
    order.items.map((item) => ({
      id: item.id,
      variantId: item.variantId ?? "",
      name: [item.productName, item.variantName].filter(Boolean).join(" · "),
      quantity: item.quantity,
      unitPrice: Number(item.unitPrice),
    })),
  );
  const [search, setSearch] = useState("");
  const catalog = (products.data ?? []).filter((product) => product.status === "active");
  const options = search.trim()
    ? catalog
        .flatMap((product) =>
          product.variants
            .filter(
              (variant) =>
                variant.status === "active" &&
                variant.stockQty > 0 &&
                `${product.name} ${variant.name} ${variant.sku}`
                  .toLowerCase()
                  .includes(search.trim().toLowerCase()),
            )
            .map((variant) => ({ variant, name: `${product.name} · ${variant.name}` })),
        )
        .slice(0, 12)
    : [];
  const deliveryAreas = (areas.data ?? []).flatMap((division) =>
    division.districts.flatMap((district) =>
      district.thanas
        .filter((thana) => thana.isDeliverable)
        .map((thana) => ({ ...thana, district: district.name, division: division.name })),
    ),
  );
  const itemChanges =
    items.length !== order.items.length ||
    items.some((item) => !order.items.some((line) => line.id === item.id && line.quantity === item.quantity));
  const invalidItems =
    itemChanges &&
    (!items.length || items.length > 50 || items.some((item) => item.quantity < 1 || item.quantity > 99));

  return (
    <OrderDialog
      open
      title="Edit order"
      description="Correct shipping details and adjust products."
      onClose={onClose}
      width="max-w-full lg:max-w-[80vw]"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (edit.isPending || invalidItems) return;
          edit.mutate(
            {
              version,
              shipping,
              shippingThanaId: thanaId || null,
              billing: same ? null : billing,
              ...(itemChanges &&
                editableItems && { items: items.map(({ variantId, quantity }) => ({ variantId, quantity })) }),
            },
            { onSuccess: onClose },
          );
        }}
      >
        <div className="grid items-start gap-5 p-4 sm:p-6 xl:grid-cols-2">
          <div className="space-y-5">
            <section className={`${orderSurface} bg-secondary/[0.03] p-4`}>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-950">
                <MapPin size={16} className="text-secondary" />
                Shipping details
              </h3>
              {deliveryAreas.length > 0 && (
                <label className={`mt-3 ${orderLabel}`}>
                  Delivery area
                  <select
                    className={orderField}
                    value={thanaId}
                    onChange={(event) => {
                      const selected = deliveryAreas.find((area) => area.id === event.target.value);
                      if (!selected) return;
                      setThanaId(selected.id);
                      setShipping((current) => ({
                        ...current,
                        region: selected.division,
                        city: selected.district,
                        area: selected.name,
                      }));
                    }}
                  >
                    <option value="" disabled>
                      Keep current fulfillment
                    </option>
                    {thanaId && !deliveryAreas.some((area) => area.id === thanaId) && (
                      <option value={thanaId}>{shipping.area}</option>
                    )}
                    {deliveryAreas.map((area) => (
                      <option key={area.id} value={area.id}>
                        {area.name}, {area.district}, {area.division}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <AddressFields value={shipping} onChange={setShipping} linkedArea={!!thanaId} />
            </section>
            <section className={`${orderSurface} p-4`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-gray-950">Billing details</h3>
                <label className="inline-flex items-center gap-2 rounded-full border border-gray-200 px-3 py-1.5 text-xs font-semibold">
                  Same as shipping
                  <input type="checkbox" checked={same} onChange={(event) => setSame(event.target.checked)} />
                </label>
              </div>
              {same ? (
                <p className="mt-4 rounded-2xl border border-dashed border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                  Billing will mirror the shipping address on save.
                </p>
              ) : (
                <AddressFields value={billing} onChange={setBilling} />
              )}
            </section>
          </div>
          <div className="space-y-5">
            <section className={`${orderSurface} p-4`}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-gray-950">Order items</h3>
                  <p className="mt-1 text-xs text-gray-500">
                    {editableItems
                      ? "Add products, remove extras, or adjust quantities."
                      : "Item totals are locked for this order."}
                  </p>
                </div>
                <span className="rounded-full bg-secondary/5 px-3 py-1.5 text-xs font-semibold text-secondary">
                  {items.length} items
                </span>
              </div>
              <ul className="mt-4 space-y-2">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-200 p-3"
                  >
                    <span className="min-w-0 flex-1 text-sm font-semibold wrap-anywhere">
                      {item.name}
                      <small className="block text-xs text-gray-500">{formatMoney(item.unitPrice)}</small>
                    </span>
                    <input
                      className={`${orderField} w-20`}
                      type="number"
                      min={1}
                      max={99}
                      required
                      disabled={!editableItems}
                      aria-label={`Quantity for ${item.name}`}
                      value={item.quantity || ""}
                      onChange={(event) =>
                        setItems((current) =>
                          current.map((line) =>
                            line.id === item.id ? { ...line, quantity: Number(event.target.value) } : line,
                          ),
                        )
                      }
                    />
                    {editableItems && (
                      <button
                        type="button"
                        className={`${orderButton} px-2 text-red-700`}
                        aria-label={`Remove ${item.name}`}
                        onClick={() => setItems((current) => current.filter((line) => line.id !== item.id))}
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-right text-sm font-semibold">
                Subtotal {formatMoney(items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0))}
              </p>
            </section>
            {editableItems && canReadProducts && (
              <section className={`${orderSurface} p-4`}>
                <label className={orderLabel}>
                  <span className="flex items-center gap-2">
                    <PackageSearch size={16} className="text-secondary" />
                    Search products
                  </span>
                  <input
                    className={orderField}
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Product name or SKU"
                  />
                </label>
                <div className="mt-3 space-y-2">
                  {options.map(({ variant, name }) => (
                    <button
                      key={variant.id}
                      type="button"
                      className={`${orderButton} w-full justify-between text-left`}
                      disabled={items.length >= 50 || items.some((item) => item.variantId === variant.id)}
                      onClick={() =>
                        setItems((current) => [
                          ...current,
                          {
                            id: variant.id,
                            variantId: variant.id,
                            name,
                            quantity: 1,
                            unitPrice: Number(variant.price),
                          },
                        ])
                      }
                    >
                      <span>{name}</span>
                      <span>{formatMoney(variant.price)}</span>
                    </button>
                  ))}
                </div>
                {search.trim() && !options.length && (
                  <p className="mt-2 text-sm text-gray-500">
                    {products.isPending ? "Loading products…" : "No matching products."}
                  </p>
                )}
                {products.error && (
                  <p role="alert" className="mt-2 text-sm text-red-700">
                    {getErrorMessage(products.error)}
                  </p>
                )}
              </section>
            )}
            {edit.error && (
              <p role="alert" className="text-sm text-red-700">
                {getErrorMessage(edit.error)}
              </p>
            )}
            {invalidItems && (
              <p role="alert" className="text-sm text-red-700">
                Keep at least one valid order item.
              </p>
            )}
          </div>
        </div>
        <OrderDialogFooter>
          <button type="button" className={orderButton} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={orderPrimary} disabled={edit.isPending || invalidItems}>
            <Save size={16} />
            {edit.isPending ? "Saving…" : "Save changes"}
          </button>
        </OrderDialogFooter>
      </form>
    </OrderDialog>
  );
}
