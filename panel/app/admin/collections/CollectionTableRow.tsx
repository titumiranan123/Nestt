"use client";

import Image from "next/image";
import Link from "next/link";
import { catalogImageSrc } from "@/features/catalog-groups/api";
import { Edit, EyeOff, Eye, Trash2 } from "lucide-react";
import {
  useApiMutation,
  useCatalogPermissions,
  useDeleteData,
} from "@/features/catalog-groups/hooks";

interface CollectionTableRowProps {
  collection: {
    id: string;
    title: string;
    slug: string;
    description?: string | null;
    thumbnail?: string | null;
    isActive: boolean;
    sortOrder: number;
    _count?: { collectionProducts: number };
  };
}

export default function CollectionTableRow({
  collection,
}: CollectionTableRowProps) {
  const permissions = useCatalogPermissions();

  const toggleMutation = useApiMutation<void>({
    request: () => ({
      method: "PATCH",
      url: `/admin/collections/${collection.id}/toggle`,
    }),
    invalidateKeys: [["collections"]],
    successMessage: collection.isActive
      ? "Collection unpublished successfully"
      : "Collection published successfully",
  });

  const deleteMutation = useDeleteData({
    url: "/admin/collections",
    invalidateKeys: [["collections"]],
    successMessage: "Collection deleted successfully",
    confirmTitle: "Delete collection?",
    confirmText: `${collection.title} will be removed from the catalog.`,
  });

  const toggleCollection = () => toggleMutation.mutate();

  const deleteCollection = () =>
    deleteMutation.mutate({ id: collection.id, name: collection.title });

  return (
    <tr className="group bg-white transition hover:bg-[#fff7f6]">
      <td className="px-5 py-4 align-top">
        <div className="flex items-center gap-3">
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[var(--line)] bg-[#fff8f7]">
            {collection.thumbnail ? (
              <Image
                src={catalogImageSrc(collection.thumbnail)}
                alt={collection.title}
                fill
                className="object-cover"
                sizes="48px"
                unoptimized
              />
            ) : (
              <div className="flex h-full items-center justify-center text-[10px] font-semibold uppercase tracking-wide text-accent/60">
                No img
              </div>
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate font-semibold text-gray-950">
              {collection.title}
            </p>
            <p className="truncate text-xs text-gray-500">{collection.slug}</p>
          </div>
        </div>
      </td>
      <td className="px-5 py-4 align-top text-sm text-gray-600">
        <p className="max-w-[420px] line-clamp-2">
          {collection.description || "No description"}
        </p>
      </td>
      <td className="px-5 py-4 align-top text-sm font-semibold text-gray-900">
        {collection._count?.collectionProducts ?? 0}
      </td>
      <td className="px-5 py-4 align-top text-sm font-semibold text-gray-900">
        {collection.sortOrder}
      </td>
      <td className="px-5 py-4 align-top">
        <span
          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
            collection.isActive
              ? "bg-green-50 text-green-700"
              : "bg-gray-100 text-gray-600"
          }`}
        >
          {collection.isActive ? "Active" : "Inactive"}
        </span>
      </td>
      <td className="px-5 py-4 align-top">
        <div className="flex flex-wrap justify-end gap-2">
          {permissions.update && (
            <Link
              href={`/admin/collections/edit/${collection.id}`}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--line)] px-2.5 py-1.5 text-xs font-semibold text-accent transition hover:bg-[#fff8f7]"
            >
              <Edit size={13} />
              Edit
            </Link>
          )}
          {permissions.update && (
            <button
              type="button"
              onClick={toggleCollection}
              disabled={toggleMutation.isPending || deleteMutation.isPending}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--line)] px-2.5 py-1.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {toggleMutation.isPending ? (
                "Saving..."
              ) : collection.isActive ? (
                <>
                  <EyeOff size={13} />
                  Unpublish
                </>
              ) : (
                <>
                  <Eye size={13} />
                  Publish
                </>
              )}
            </button>
          )}
          {permissions.remove && (
            <button
              type="button"
              onClick={deleteCollection}
              disabled={deleteMutation.isPending || toggleMutation.isPending}
              className="inline-flex items-center gap-1 rounded-md border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Trash2 size={13} />
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}
