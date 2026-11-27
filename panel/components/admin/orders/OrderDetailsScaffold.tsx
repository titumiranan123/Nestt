"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ChevronRight, CircleAlert, Package } from "lucide-react";
import { type ReactNode } from "react";

import { formatMoney, shortId, type OrderItem } from "./orderUi";

type SectionShellProps = {
  action?: ReactNode;
  children: ReactNode;
  description?: string;
  icon: ReactNode;
  id?: string;
  title: string;
};

export function SectionShell({
  action,
  children,
  description,
  icon,
  id,
  title,
}: SectionShellProps) {
  return (
    <section
      id={id}
      className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-200 bg-white px-5 py-4">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-secondary/10 text-secondary">
            {icon}
          </span>
          <div>
            <h2 className="text-base font-semibold text-gray-950">{title}</h2>
            {description ? (
              <p className="mt-1 text-sm text-gray-500">{description}</p>
            ) : null}
          </div>
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      <div>{children}</div>
    </section>
  );
}

export function InfoRow({
  label,
  mono = false,
  value,
}: {
  label: string;
  mono?: boolean;
  value: ReactNode;
}) {
  return (
    <div className="border-b border-gray-200 px-0 py-2.5 last:border-b-0">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
        {label}
      </p>
      <div
        className={`mt-1 text-sm font-semibold text-gray-900 wrap-anywhere ${mono ? "font-mono" : ""}`}
      >
        {value}
      </div>
    </div>
  );
}

export function MetricCard({
  hint,
  icon,
  label,
  value,
}: {
  hint?: ReactNode;
  icon: ReactNode;
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-secondary/[0.03] p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
            {label}
          </p>
          <p className="mt-2 text-xl font-bold text-gray-950">{value}</p>
          {hint ? <p className="mt-1 text-xs text-gray-500">{hint}</p> : null}
        </div>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-secondary">
          {icon}
        </span>
      </div>
    </div>
  );
}

export function ItemCard({ item }: { item: OrderItem }) {
  return (
    <article className="flex gap-4 rounded-2xl border border-gray-200 bg-secondary/[0.03] p-4">
      <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-secondary/10 bg-white">
        {item.image ? (
          <Image
            src={item.image}
            alt={item.productName}
            fill
            sizes="64px"
            unoptimized
            className="object-cover"
          />
        ) : (
          <Package size={20} className="text-secondary" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-semibold text-gray-950">
              {item.productName}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {item.variantName || "Default variant"}
              {item.sku ? ` \u2022 ${item.sku}` : ""}
            </p>
          </div>
          <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-gray-700">
            x{item.quantity}
          </span>
        </div>

        <div className="mt-3 grid gap-2 text-sm text-gray-600 sm:grid-cols-3">
          <InfoRow label="Unit price" value={formatMoney(item.unitPrice)} />
          <InfoRow label="Subtotal" value={formatMoney(item.totalPrice)} />
          <InfoRow label="Item ID" value={shortId(item.id)} mono />
        </div>
      </div>
    </article>
  );
}

export function OrderDetailsErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="min-h-[calc(100vh-7rem)] rounded-2xl p-4 sm:p-5 bg-gradient-to-b from-white/70 via-secondary/[0.04] to-secondary/[0.04]">
      <div className="mx-auto max-w-[1600px]">
        <div className="mb-5 flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white px-5 py-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-500">
              <Link
                href="/admin"
                className="inline-flex items-center gap-1 text-secondary"
              >
                <ArrowLeft size={15} />
                Home
              </Link>
              <ChevronRight size={15} />
              <Link href="/admin/orders" className="text-secondary">
                Orders
              </Link>
              <ChevronRight size={15} />
              <span>Order details</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-950">Order details</h1>
            <p className="mt-1 max-w-3xl text-sm text-gray-500">
              We could not load this order right now.
            </p>
          </div>
        </div>

        <section className="mx-auto max-w-3xl overflow-hidden rounded-xl border border-gray-200 bg-white p-6 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
            <CircleAlert size={24} />
          </div>
          <h2 className="mt-4 text-xl font-bold text-gray-950">
            Order not available
          </h2>
          <p className="mt-2 text-sm text-gray-500">
            The order may have been deleted, or you may not have permission to
            view it.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/admin/orders"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-secondary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-secondary/90 disabled:cursor-not-allowed disabled:opacity-60 shadow-[0_8px_18px_rgba(255,100,88,0.18)]"
            >
              Back to orders
            </Link>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:border-gray-300 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Try again
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

