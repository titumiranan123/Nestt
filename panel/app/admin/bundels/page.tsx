"use client";

import { useSearchParams } from "next/navigation";
import {
  CatalogFilters,
  CatalogLoadState,
  CatalogPagination,
  catalogListParams,
} from "@/components/admin/catalog-groups/CatalogListControls";
import {
  useCatalogPermissions,
  useGetData,
} from "@/features/catalog-groups/hooks";
import type { CatalogPage } from "@/features/catalog-groups/api";
import Link from "next/link";
import BundleRow from "./BundleRow";

interface Bundle {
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
  media?: Array<{ url: string; alt?: string | null; isPrimary?: boolean }>;
  _count?: { items: number };
}

export default function BundlesPage() {
  const params = useSearchParams();
  const permissions = useCatalogPermissions();
  const { page, limit, query } = catalogListParams(params, [
    "isActive",
    "isPublished",
    "deleted",
  ]);
  const result = useGetData<CatalogPage<Bundle>>({
    queryKey: ["bundles", query.toString()],
    url: `/admin/bundles?${query}`,
  });
  const bundles = result.data?.items ?? [];
  const meta = result.data?.meta;
  const rowOffset = (page - 1) * limit;
  const deleted = query.get("deleted") === "true";

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-accent">
            Bundle manager
          </p>
          <h1 className="admin-page-title">Bundles</h1>
          <p className="admin-page-description">
            Manage bundle pricing, products, media, sale state, and publish
            controls.
          </p>
        </div>
        {permissions.create && (
          <Link href="/admin/bundels/create" className="admin-btn-primary">
            + Create Bundle
          </Link>
        )}
      </div>

      <CatalogFilters
        searchPlaceholder="Search bundle name, SKU, or description"
        className="lg:grid-cols-[minmax(0,1fr)_160px_160px_160px]"
        selects={[
          {
            name: "isActive",
            ariaLabel: "Bundle active state",
            options: [
              { value: "", label: "All active state" },
              { value: "true", label: "Active" },
              { value: "false", label: "Inactive" },
            ],
          },
          {
            name: "isPublished",
            ariaLabel: "Bundle publish state",
            options: [
              { value: "", label: "All publish state" },
              { value: "true", label: "Published" },
              { value: "false", label: "Draft" },
            ],
          },
          {
            name: "deleted",
            ariaLabel: "Bundle workspace",
            options: [
              { value: "", label: "Current bundles" },
              { value: "true", label: "Trash" },
            ],
          },
        ]}
      />

      {result.isPending || result.isError ? (
        <CatalogLoadState
          error={result.error}
          retry={() => void result.refetch()}
        />
      ) : bundles.length === 0 && page <= (meta?.totalPages ?? 1) ? (
        <div className="admin-card py-12 text-center">
          <p className="font-semibold text-gray-700">
            {deleted ? "Trash is empty." : "No bundles found."}
          </p>
          {!deleted && permissions.create && (
            <Link
              href="/admin/bundels/create"
              className="mt-3 inline-block text-accent"
            >
              Create your first bundle
            </Link>
          )}
        </div>
      ) : (
        <>
          <div className="admin-table-card">
            <div className="overflow-x-auto">
              <table className="min-w-7xl w-full border-collapse">
                <thead>
                  <tr className="admin-table-head">
                    <th className="w-16 px-4 py-3 text-left">#</th>
                    <th className="px-4 py-3 text-left">Bundle</th>
                    <th className="px-4 py-3 text-left">Category</th>
                    <th className="px-4 py-3 text-left">Pricing</th>
                    <th className="px-4 py-3 text-left">Items</th>
                    <th className="px-4 py-3 text-left">Status</th>
                    <th className="px-4 py-3 text-left">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {bundles.map((bundle, index) => (
                    <BundleRow
                      key={bundle.id}
                      bundle={bundle}
                      index={rowOffset + index + 1}
                      isDeleted={deleted}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <CatalogPagination
            currentPage={meta?.page ?? page}
            totalPages={meta?.totalPages ?? 1}
            totalEntries={meta?.total ?? bundles.length}
            pageSize={meta?.limit ?? limit}
          />
        </>
      )}
    </div>
  );
}
