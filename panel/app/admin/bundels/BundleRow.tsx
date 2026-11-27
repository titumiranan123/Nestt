"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  catalogImageSrc,
  catalogRequest,
  type CatalogMethod,
} from "@/features/catalog-groups/api";
import { useCatalogPermissions } from "@/features/catalog-groups/hooks";
import { confirmAdminAction } from "@/lib/admin-swal";
import { toastError, toastSuccess } from "@/lib/alert";
import { getErrorMessage } from "@/lib/api/errors";
import { BadgeInfo, Edit3, Eye, EyeOff, Star, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

type BundleRowProps = {
  bundle: {
    id: string;
    sku: string;
    name: string;
    slug: string;
    subtitle?: string | null;
    originalPrice: number | string;
    bundlePrice: number | string;
    savings?: number | string | null;
    isActive: boolean;
    isPublished: boolean;
    isFeatured: boolean;
    isOnSale: boolean;
    bundleCategory?: { id: string; name: string; slug: string };
    media?: Array<{
      url: string;
      type?: string;
      alt?: string | null;
      isPrimary?: boolean;
    }>;
    _count?: { items: number };
  };
  index: number;
  isDeleted?: boolean;
};

const money = (value: number | string | null | undefined) =>
  `Tk. ${Number(value ?? 0).toLocaleString()}`;

export default function BundleRow({
  bundle,
  index,
  isDeleted = false,
}: BundleRowProps) {
  const queryClient = useQueryClient();
  const permissions = useCatalogPermissions();
  const [busyAction, setBusyAction] = useState<
    "published" | "active" | "featured" | "sale" | "delete" | null
  >(null);
  const image = bundle.media?.find((item) => item.type !== "video");
  const itemCount = bundle._count?.items ?? 0;
  const savings = Number(bundle.savings ?? 0);

  async function runAction(
    method: CatalogMethod,
    suffix: string,
    action: NonNullable<typeof busyAction>,
    success: string,
    confirmation?: { title: string; text: string },
  ) {
    if (busyAction) return;
    setBusyAction(action);
    try {
      if (
        confirmation &&
        !(await confirmAdminAction(confirmation.title, confirmation.text))
      )
        return;
      await catalogRequest(method, `/admin/bundles/${bundle.id}${suffix}`);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["bundles"] }),
        queryClient.invalidateQueries({ queryKey: ["bundle-categories"] }),
      ]);
      void toastSuccess(success);
    } catch (error) {
      void toastError(getErrorMessage(error));
    } finally {
      setBusyAction(null);
    }
  }

  const runToggle = (
    key: "published" | "active" | "featured" | "sale",
    success: string,
  ) => runAction("PATCH", `/toggle-${key}`, key, success);

  const deleteBundle = () =>
    runAction("DELETE", "", "delete", "Bundle moved to Trash.", {
      title: "Delete bundle?",
      text: `${bundle.name} will be moved to Trash.`,
    });

  const restoreBundle = () =>
    runAction("PATCH", "/restore", "delete", "Bundle restored.", {
      title: "Restore bundle?",
      text: `${bundle.name} will return to the current list as an inactive draft.`,
    });

  const permanentDelete = () =>
    runAction("DELETE", "/permanent", "delete", "Bundle permanently deleted.", {
      title: "Permanently delete bundle?",
      text: "Permanent deletion cannot be undone. Remove bundle items before deleting.",
    });

  return (
    <tr className="border-b border-[var(--line)] transition-colors hover:bg-[#fff8f7]">
      <td className="px-4 py-4 align-top text-sm font-semibold text-gray-400">
        {String(index).padStart(2, "0")}
      </td>
      <td className="px-4 py-4 align-top">
        <div className="flex items-start gap-3">
          <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-[var(--line)] bg-[#fff8f7]">
            {image ? (
              <Image
                src={catalogImageSrc(image.url)}
                alt={image.alt ?? bundle.name}
                fill
                className="object-cover"
                sizes="56px"
                unoptimized
              />
            ) : (
              <div className="flex h-full items-center justify-center text-[10px] font-semibold uppercase tracking-wide text-accent/60">
                No image
              </div>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-sm font-semibold text-gray-950">
                {bundle.name}
              </p>
              {bundle.isFeatured && <Badge tone="amber" label="Featured" />}
            </div>
            <p className="mt-0.5 text-xs font-semibold uppercase tracking-wide text-accent">
              {bundle.sku}
            </p>
            <p className="mt-1 line-clamp-2 max-w-[32rem] text-sm text-gray-500">
              {bundle.subtitle || "No subtitle added yet."}
            </p>
          </div>
        </div>
      </td>
      <td className="px-4 py-4 align-top">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-gray-900">
            {bundle.bundleCategory?.name ?? "No category"}
          </p>
          <p className="text-xs text-gray-500">
            {bundle.bundleCategory?.slug ?? "Category not linked"}
          </p>
        </div>
      </td>
      <td className="px-4 py-4 align-top">
        <div className="space-y-1">
          <p className="text-sm font-bold text-gray-950">
            {money(bundle.bundlePrice)}
          </p>
          <p className="text-xs text-gray-500">
            Original {money(bundle.originalPrice)}
          </p>
          {savings > 0 && (
            <p className="text-xs font-semibold text-green-700">
              Save {money(savings)}
            </p>
          )}
        </div>
      </td>
      <td className="px-4 py-4 align-top">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
            <BadgeInfo size={15} className="text-accent" />
            {itemCount} items
          </div>
          {bundle.isOnSale && <Badge tone="red" label="Sale running" />}
        </div>
      </td>
      <td className="px-4 py-4 align-top">
        <div className="flex flex-wrap gap-2">
          <Badge
            active={bundle.isPublished}
            label={bundle.isPublished ? "Published" : "Draft"}
          />
          <Badge
            active={bundle.isActive}
            label={bundle.isActive ? "Active" : "Inactive"}
          />
          {bundle.isOnSale && <Badge tone="red" label="On Sale" />}
        </div>
      </td>
      <td className="px-4 py-4 align-top">
        <div className="flex flex-wrap gap-2">
          {!isDeleted && permissions.update && (
            <Link
              href={`/admin/bundels/edit/${bundle.id}`}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-xs font-semibold text-gray-700 transition hover:border-accent/30 hover:bg-[#fff8f7]"
            >
              <Edit3 size={14} /> Edit
            </Link>
          )}
          {isDeleted ? (
            <>
              {permissions.update && (
                <button
                  type="button"
                  onClick={restoreBundle}
                  disabled={!!busyAction}
                  className="rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white"
                >
                  Restore
                </button>
              )}
              {permissions.remove && (
                <button
                  type="button"
                  onClick={permanentDelete}
                  disabled={!!busyAction}
                  className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700"
                >
                  Permanent Delete
                </button>
              )}
            </>
          ) : permissions.update ? (
            <>
              <button
                type="button"
                onClick={() =>
                  runToggle(
                    "published",
                    bundle.isPublished
                      ? "Bundle moved to draft"
                      : "Bundle published successfully",
                  )
                }
                disabled={!!busyAction}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-accent px-3 py-2 text-xs font-semibold text-white transition hover:bg-accent/90 disabled:opacity-60"
              >
                {bundle.isPublished ? <EyeOff size={14} /> : <Eye size={14} />}
                {busyAction === "published"
                  ? "Saving..."
                  : bundle.isPublished
                    ? "Draft"
                    : "Publish"}
              </button>
            </>
          ) : null}
          {!isDeleted && permissions.update && (
            <>
              <button
                type="button"
                onClick={() =>
                  runToggle(
                    "featured",
                    bundle.isFeatured
                      ? "Bundle removed from featured"
                      : "Bundle marked as featured",
                  )
                }
                disabled={!!busyAction}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-xs font-semibold text-accent transition hover:border-accent/30 hover:bg-[#fff8f7] disabled:opacity-60"
              >
                <Star size={14} />{" "}
                {busyAction === "featured" ? "Saving..." : "Featured"}
              </button>
              <button
                type="button"
                onClick={() =>
                  runToggle(
                    "active",
                    bundle.isActive
                      ? "Bundle deactivated successfully"
                      : "Bundle activated successfully",
                  )
                }
                disabled={!!busyAction}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-xs font-semibold text-gray-700 transition hover:border-accent/30 hover:bg-[#fff8f7] disabled:opacity-60"
              >
                {busyAction === "active"
                  ? "Saving..."
                  : bundle.isActive
                    ? "Deactivate"
                    : "Activate"}
              </button>
              <button
                type="button"
                onClick={() =>
                  runToggle(
                    "sale",
                    bundle.isOnSale
                      ? "Sale disabled successfully"
                      : "Sale enabled successfully",
                  )
                }
                disabled={!!busyAction}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-xs font-semibold text-accent transition hover:border-accent/30 hover:bg-[#fff8f7] disabled:opacity-60"
              >
                {busyAction === "sale"
                  ? "Saving..."
                  : bundle.isOnSale
                    ? "Stop Sale"
                    : "Start Sale"}
              </button>
            </>
          )}
          {!isDeleted && permissions.remove && (
            <button
              type="button"
              onClick={deleteBundle}
              disabled={!!busyAction}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-60"
            >
              <Trash2 size={14} />{" "}
              {busyAction === "delete" ? "Deleting..." : "Delete"}
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}

function Badge({
  active,
  label,
  tone = "neutral",
}: {
  active?: boolean;
  label: string;
  tone?: "neutral" | "amber" | "red";
}) {
  const classes =
    tone === "amber"
      ? "bg-[#fff4cc] text-[#8a6200]"
      : tone === "red"
        ? "bg-red-50 text-red-600"
        : active
          ? "bg-green-50 text-green-700"
          : "bg-gray-100 text-gray-600";

  return <span className={`admin-badge ${classes}`}>{label}</span>;
}
