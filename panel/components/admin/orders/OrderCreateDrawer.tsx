"use client";

import { useQuery } from "@tanstack/react-query";
import { CreditCard, Minus, PackageSearch, Plus, ShoppingBag, Tag, Trash2, UserRound } from "lucide-react";
import { useDeferredValue, useRef, useState } from "react";
import { deliveryQueries } from "@/features/delivery/hooks";
import { ordersApi } from "@/features/orders/api";
import { useCreateOrder } from "@/features/orders/hooks";
import type { AdminOrderInput, OrderRecord } from "@/features/orders/types";
import { productQueries } from "@/features/products/hooks";
import { getErrorMessage } from "@/lib/api/errors";
import { OrderDialog } from "./OrderDialog";
import { formatMoney, orderButton, orderPrimary } from "./orderUi";

const box = "min-w-0 rounded-xl border border-slate-200 bg-white";
const title = "mb-4 flex items-center gap-2.5 text-base font-semibold text-slate-900";
const orderLabel = "block space-y-1.5 text-sm font-medium text-slate-700";
const orderField = "block w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-base font-normal text-slate-900 outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-secondary focus:ring-2 focus:ring-secondary/15 disabled:opacity-50 sm:text-sm";
const paymentMethods = {
  CASH: "Cash received",
  CASH_ON_DELIVERY: "Cash / COD",
  BANK_TRANSFER: "Bank transfer",
  SSL_COMMERZ: "SSLCommerz / Online",
};

export function OrderCreateDrawer({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (order: OrderRecord) => void;
}) {
  return (
    <OrderDialog
      open={open}
      title="Create order"
      description="Add customer details, choose products, and review payment before submitting."
      onClose={onClose}
      width="max-w-[1440px]"
    >
      <div className="bg-slate-50/70 p-4 sm:p-5">
        <OrderCreateForm onCreated={onCreated} />
      </div>
    </OrderDialog>
  );
}

export function OrderCreateForm({ onCreated }: { onCreated: (order: OrderRecord) => void }) {
  const products = useQuery(productQueries.list);
  const areas = useQuery(deliveryQueries.areas);
  const create = useCreateOrder();
  const request = useRef<{ signature: string; id: string } | null>(null);
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [categoryId, setCategoryId] = useState("");
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [quantityDraft, setQuantityDraft] = useState<{ id: string; value: string } | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [emergency, setEmergency] = useState("");
  const [email, setEmail] = useState("");
  const [fulfillment, setFulfillment] = useState<"DELIVERY" | "PICKUP">("DELIVERY");
  const [areaId, setAreaId] = useState("");
  const [address, setAddress] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [coupon, setCoupon] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [discount, setDiscount] = useState("0");
  const [paid, setPaid] = useState("0");
  const [method, setMethod] = useState<AdminOrderInput["paymentMethod"]>("CASH_ON_DELIVERY");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const searchTerm = useDeferredValue(search.trim().toLowerCase());
  const quotePhone = useDeferredValue(phone);
  const activeProducts = (products.data ?? []).filter((product) => product.status === "active");
  const categories = Array.from(
    new Map(activeProducts.filter((product) => product.category).map((product) => [product.categoryId, product.category!])).values(),
  ).sort((a, b) => a.name.localeCompare(b.name));
  const catalog = activeProducts
    .flatMap((product) =>
      product.variants
        .filter((variant) => variant.status === "active")
        .map((variant) => ({ variant, name: `${product.name} · ${variant.name}`, categoryId: product.categoryId })),
    );
  const visible = catalog.filter(
          ({ variant, name, categoryId: productCategoryId }) =>
            variant.stockQty > 0 &&
            (!categoryId || productCategoryId === categoryId) &&
            `${name} ${variant.sku}`.toLowerCase().includes(searchTerm),
        );
  const cart = catalog.flatMap(({ variant, name }) =>
    quantities[variant.id] ? [{ variant, name, quantity: quantities[variant.id] }] : [],
  );
  const items = cart.map(({ variant, quantity }) => ({ variantId: variant.id, quantity }));
  const deliveryAreas = (areas.data ?? []).flatMap((division) =>
    division.districts.flatMap((district) =>
      district.thanas
        .filter((thana) => thana.isDeliverable)
        .map((thana) => ({ ...thana, district: district.name, division: division.name })),
    ),
  );
  const quoteInput = {
    items,
    phone: appliedCoupon ? quotePhone : undefined,
    shippingThanaId: fulfillment === "DELIVERY" ? areaId || null : null,
    couponCode: appliedCoupon || undefined,
    discountAmount: Number(discount) || 0,
  };
  const quote = useQuery({
    queryKey: ["admin", "orders", "pos-quote", quoteInput],
    queryFn: ({ signal }) => ordersApi.quote(quoteInput, signal),
    enabled: !!items.length && (fulfillment === "PICKUP" || !!areaId),
    retry: false,
    staleTime: 0,
    meta: { silent: true },
  });
  const total = Number(quote.data?.totalAmount ?? 0);
  const paidAmount = Number(paid);
  const invalidPaid = !Number.isFinite(paidAmount) || paidAmount < 0 || paidAmount > total;
  const canSubmit =
    !!quote.data &&
    !quote.isFetching &&
    !quote.error &&
    !create.isPending &&
    (!appliedCoupon || quotePhone === phone) &&
    !invalidPaid &&
    !!items.length;

  function quantity(id: string, value: number) {
    const max = Math.min(99, catalog.find(({ variant }) => variant.id === id)?.variant.stockQty ?? 0);
    setQuantities((current) => ({ ...current, [id]: Math.min(max, Math.max(0, value)) }));
  }

  return (
    <form
      className="grid min-w-0 grid-cols-1 items-start gap-4 font-normal text-slate-700 lg:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,calc(31.25%_+_200px))_minmax(0,1fr)]"
      onSubmit={(event) => {
        event.preventDefault();
        if (!canSubmit) return;
        const input: AdminOrderInput = {
          ...quoteInput,
          customerName: customerName.trim(),
          phone: phone.trim(),
          emergencyContactPhone: emergency.trim(),
          email: email.trim() || null,
          fulfillmentType: fulfillment,
          shippingAddress: fulfillment === "DELIVERY" ? address.trim() : null,
          shippingPostalCode: fulfillment === "DELIVERY" ? postalCode.trim() || null : null,
          paymentMethod: method,
          paymentStatus: method === "SSL_COMMERZ" ? "PENDING" : "UNPAID",
          paymentReference: reference.trim() || null,
          paidAmount,
          expectedTotal: total,
          source: "POS",
          notes: notes.trim() || null,
        };
        const signature = JSON.stringify(input);
        if (request.current?.signature !== signature) request.current = { signature, id: crypto.randomUUID() };
        create.mutate({ ...input, requestId: request.current.id }, { onSuccess: onCreated });
      }}
    >
      <div className="min-w-0 space-y-4">
        <section className={`${box} space-y-4 p-5`}>
          <h2 className={title}>
            <UserRound size={18} className="text-[#ff625c]" />
            Customer Information
          </h2>
          <label className={orderLabel}>
            Mobile number <span aria-hidden="true" className="text-secondary">*</span>
            <input
              className={orderField}
              type="tel"
              minLength={7}
              maxLength={20}
              required
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="Customer mobile number"
            />
          </label>
          <label className={orderLabel}>
            Emergency mobile number <span aria-hidden="true" className="text-secondary">*</span>
            <input
              className={orderField}
              type="tel"
              minLength={7}
              maxLength={20}
              required
              value={emergency}
              onChange={(event) => setEmergency(event.target.value)}
              placeholder="Alternate number"
            />
          </label>
          <label className={orderLabel}>
            Customer name <span aria-hidden="true" className="text-secondary">*</span>
            <input
              className={orderField}
              required
              maxLength={100}
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              placeholder="Name"
            />
          </label>
          <label className={orderLabel}>
            Email
            <input
              className={orderField}
              type="email"
              maxLength={255}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Optional email"
            />
          </label>
          <label className={orderLabel}>
            Fulfillment
            <select
              className={orderField}
              aria-label="Fulfillment"
              value={fulfillment}
              onChange={(event) => setFulfillment(event.target.value as typeof fulfillment)}
            >
              <option value="PICKUP">Store pickup</option>
              <option value="DELIVERY">Delivery</option>
            </select>
          </label>
          {fulfillment === "DELIVERY" && (
            <>
              <label className={orderLabel}>
                Address <span aria-hidden="true" className="text-secondary">*</span>
                <textarea
                  className={orderField}
                  required
                  maxLength={500}
                  rows={2}
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                />
              </label>
              <label className={orderLabel}>
                Area / Thana <span aria-hidden="true" className="text-secondary">*</span>
                <select
                  className={orderField}
                  required
                  value={areaId}
                  onChange={(event) => setAreaId(event.target.value)}
                >
                  <option value="">{areas.isPending ? "Loading areas…" : "Select delivery area"}</option>
                  {deliveryAreas.map((area) => (
                    <option key={area.id} value={area.id}>
                      {area.name}, {area.district}, {area.division}
                    </option>
                  ))}
                </select>
              </label>
              <label className={orderLabel}>
                Postal code
                <input
                  className={orderField}
                  maxLength={20}
                  value={postalCode}
                  onChange={(event) => setPostalCode(event.target.value)}
                />
              </label>
              {areas.error && (
                <p role="alert" className="text-sm text-red-700">
                  {getErrorMessage(areas.error)}
                </p>
              )}
            </>
          )}
        </section>
        <section className={`${box} p-5`}>
          <h2 className={title}>
            <Tag size={18} className="text-[#ff625c]" />
            Coupon
          </h2>
          <label>
            <span className="sr-only">Coupon code</span>
            <input
              className={orderField}
              maxLength={64}
              placeholder="Enter code (e.g. SAVE10)"
              value={coupon}
              onChange={(event) => setCoupon(event.target.value)}
            />
          </label>
          {appliedCoupon ? (
            <button
              type="button"
              className={`mt-2 ${orderButton}`}
              onClick={() => {
                setAppliedCoupon("");
                setCoupon("");
              }}
            >
              Remove {appliedCoupon}
            </button>
          ) : (
            <button
              type="button"
              className={`mt-2 ${orderButton}`}
              disabled={!coupon.trim() || !items.length}
              onClick={() => setAppliedCoupon(coupon.trim())}
            >
              Apply coupon
            </button>
          )}
        </section>
      </div>

      <section className={`${box} p-5`}>
        <h2 className={title}>
          <PackageSearch size={18} className="text-[#ff625c]" />
          Search products
        </h2>
        <div className="relative" onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setSearchOpen(false);
        }} onKeyDown={(event) => {
          if (event.key === "Escape" && searchOpen) {
            event.preventDefault();
            event.stopPropagation();
            setSearchOpen(false);
          }
        }}>
          <label className={`${orderLabel} mb-3`}>
            Category
            <select className={orderField} value={categoryId} onChange={(event) => {
              const value = event.target.value;
              setCategoryId(value);
              setSearchOpen(Boolean(value || search.trim()));
            }}>
              <option value="">All categories</option>
              {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </label>
          <label className={orderLabel}>
            <span className="sr-only">Search products</span>
            <input
              className={orderField}
              type="search"
              placeholder="Search products by name or SKU"
              value={search}
              aria-expanded={searchOpen && Boolean(search.trim() || categoryId)}
              aria-controls="order-product-results"
              onFocus={() => setSearchOpen(Boolean(search.trim() || categoryId))}
              onChange={(event) => {
                setSearch(event.target.value);
                setSearchOpen(Boolean(event.target.value.trim() || categoryId));
              }}
              onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }}
            />
          </label>
          {searchOpen && (search.trim() || categoryId) && (
            <div id="order-product-results" className="absolute inset-x-0 top-full z-20 mt-2 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
              {products.error ? (
                <p role="alert" className="p-3 text-sm text-red-700">{getErrorMessage(products.error)}</p>
              ) : !visible.length ? (
                <p className="p-3 text-sm text-slate-500">{products.isPending ? "Loading products…" : "No products with stock found."}</p>
              ) : (
                <ul className="remark-history-scroll grid max-h-80 grid-cols-1 gap-2 overflow-y-auto overscroll-contain pr-1">
                  {visible.map(({ variant, name }) => (
                    <li key={variant.id}>
                      <button
                        className="flex min-h-16 w-full cursor-pointer items-center gap-4 rounded-lg border border-slate-200 bg-white px-4 py-3 text-left transition hover:border-secondary/30 hover:bg-secondary/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary disabled:cursor-not-allowed disabled:opacity-50"
                        type="button"
                        disabled={(quantities[variant.id] ?? 0) >= Math.min(99, variant.stockQty) || (!quantities[variant.id] && cart.length >= 50)}
                        onClick={() => quantity(variant.id, (quantities[variant.id] || 0) + 1)}
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium leading-5 text-slate-800 wrap-anywhere">{name}</span>
                          <span className="mt-1 block text-xs font-normal leading-4 text-slate-500">{formatMoney(variant.price)} · {variant.stockQty} in stock</span>
                        </span>
                        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-secondary/10 text-secondary"><Plus size={16} aria-hidden="true" /></span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
        <div className="mt-5 border-t border-slate-100 pt-4">
          <h2 className={title}>
            <ShoppingBag size={18} className="text-[#ff625c]" />
            Order items
          </h2>
          {!cart.length && (
            <p className="rounded-xl border border-dashed border-[#f2ddd8] p-5 text-center text-sm text-slate-500">
              Search and add products to start the order.
            </p>
          )}
          <ul className="space-y-2">
            {cart.map(({ variant, name, quantity: count }) => (
              <li
                key={variant.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3"
              >
                <div className="min-w-0 flex-1 text-sm font-medium wrap-anywhere">
                  {name}
                  <p className="mt-1 text-xs font-normal text-slate-500">
                    {variant.sku} · {formatMoney(variant.price)}
                  </p>
                </div>
                <div className="flex h-9 shrink-0 items-center overflow-hidden rounded-lg border border-slate-200 bg-white focus-within:border-secondary focus-within:ring-2 focus-within:ring-secondary/15">
                  <button type="button" aria-label={`Decrease quantity for ${name}`} disabled={count <= 1} onClick={() => { setQuantityDraft(null); quantity(variant.id, count - 1); }} className="grid size-7 shrink-0 cursor-pointer place-items-center text-slate-500 hover:bg-secondary/5 hover:text-secondary disabled:cursor-not-allowed disabled:opacity-40">
                    <Minus size={14} />
                  </button>
                  <input
                    aria-label={`Quantity for ${name}`}
                    className="h-full w-8 min-w-0 border-x border-slate-100 bg-transparent p-0 text-center text-sm font-normal tabular-nums text-slate-900 outline-none"
                    type="text"
                    inputMode="numeric"
                    maxLength={2}
                    value={quantityDraft?.id === variant.id ? quantityDraft.value : String(count)}
                    onChange={(event) => {
                      const value = event.target.value;
                      if (/^\d*$/.test(value)) setQuantityDraft({ id: variant.id, value });
                    }}
                    onBlur={() => {
                      if (quantityDraft?.id === variant.id && quantityDraft.value) {
                        quantity(variant.id, Math.max(1, Number(quantityDraft.value)));
                      }
                      setQuantityDraft(null);
                    }}
                    onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); event.currentTarget.blur(); } }}
                  />
                  <button type="button" aria-label={`Increase quantity for ${name}`} disabled={count >= Math.min(99, variant.stockQty)} onClick={() => { setQuantityDraft(null); quantity(variant.id, count + 1); }} className="grid size-7 shrink-0 cursor-pointer place-items-center text-slate-500 hover:bg-secondary/5 hover:text-secondary disabled:cursor-not-allowed disabled:opacity-40">
                    <Plus size={14} />
                  </button>
                </div>
                <strong className="text-sm font-semibold">{formatMoney(Number(variant.price) * count)}</strong>
                <button
                  type="button"
                  aria-label={`Remove ${name}`}
                  className={`${orderButton} px-2 text-red-700`}
                  onClick={() => quantity(variant.id, 0)}
                >
                  <Trash2 size={15} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={`${box} lg:col-span-2 xl:col-span-1 xl:sticky xl:top-4`}>
        <header className="border-b border-slate-100 px-5 py-4">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#ff625c]">
            <CreditCard size={18} />
            Checkout
          </p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">Payment summary</h2>
          <p className="mt-1 text-sm text-slate-500">Review totals and collect payment.</p>
        </header>
        <div className="space-y-4 p-5">
          <div className="space-y-3 border-b border-slate-100 pb-4 text-sm">
            <p className="flex justify-between gap-2">
              <span>Subtotal</span>
              <strong className="font-medium text-slate-900">
                {formatMoney(
                  quote.data?.subTotal ??
                    cart.reduce((sum, item) => sum + Number(item.variant.price) * item.quantity, 0),
                )}
              </strong>
            </p>
            {Number(quote.data?.couponDiscount) > 0 && (
              <p className="flex justify-between gap-2 text-emerald-700">
                <span>Coupon discount</span>
                <strong className="font-medium">−{formatMoney(quote.data?.couponDiscount)}</strong>
              </p>
            )}
            {fulfillment === "DELIVERY" && (
              <p className="flex justify-between gap-2">
                <span>Delivery</span>
                <strong className="font-medium text-slate-900">{quote.data ? formatMoney(quote.data.shippingCharge) : "—"}</strong>
              </p>
            )}
            <label className="flex items-center justify-between gap-2">
              <span>Manual discount</span>
              <input
                className={`${orderField} !w-28 shrink-0 text-right`}
                type="number"
                min={0}
                step="0.01"
                value={discount}
                onChange={(event) => setDiscount(event.target.value)}
              />
            </label>
          </div>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <span className="text-sm font-medium uppercase text-slate-600">Total</span>
            <strong className="text-2xl font-semibold">{quote.data ? formatMoney(total) : "—"}</strong>
          </div>
          <label className={orderLabel}>
            Paid amount
            <input
              className={`${orderField} text-right`}
              type="number"
              min={0}
              step="0.01"
              max={quote.data ? total : undefined}
              value={paid}
              onChange={(event) => setPaid(event.target.value)}
            />
          </label>
          <label className={orderLabel}>
            Payment method
            <select
              className={orderField}
              aria-label="Payment method"
              value={method}
              onChange={(event) => setMethod(event.target.value as typeof method)}
            >
              {Object.entries(paymentMethods).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className={orderLabel}>
            Payment reference
            <input
              className={orderField}
              maxLength={255}
              value={reference}
              onChange={(event) => setReference(event.target.value)}
            />
          </label>
          <label className={orderLabel}>
            Order note
            <textarea
              className={orderField}
              maxLength={2000}
              rows={2}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
          </label>
          <div className="border-t border-slate-100 pt-4">
            <p className="text-xs font-medium uppercase text-slate-500">Amount due</p>
            <p
              className={`mt-1 text-2xl font-semibold ${total > paidAmount ? "text-red-600" : "text-emerald-700"}`}
            >
              {quote.data ? formatMoney(Math.max(0, total - paidAmount)) : "—"}
            </p>
          </div>
          {quote.error && (
            <p role="alert" className="text-sm text-red-700">
              {getErrorMessage(quote.error)}
            </p>
          )}
          {create.error && (
            <p role="alert" className="text-sm text-red-700">
              {getErrorMessage(create.error)}
            </p>
          )}
          {invalidPaid && quote.data && (
            <p role="alert" className="text-sm text-red-700">
              Paid amount cannot exceed the total.
            </p>
          )}
          <button className={`${orderPrimary} w-full py-3`} type="submit" disabled={!canSubmit}>
            {create.isPending ? "Creating…" : "Create order"}
          </button>
          {!!items.length && (
            <button
              type="button"
              className={`${orderButton} w-full`}
              disabled={quote.isFetching || (fulfillment === "DELIVERY" && !areaId)}
              onClick={() => void quote.refetch()}
            >
              Refresh totals
            </button>
          )}
        </div>
      </section>
    </form>
  );
}
