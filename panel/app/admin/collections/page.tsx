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
import CollectionTableRow from "./CollectionTableRow";

interface Collection {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  thumbnail?: string | null;
  isActive: boolean;
  sortOrder: number;
  _count?: { collectionProducts: number };
}

export default function CollectionsPage() {
  const params = useSearchParams();
  const permissions = useCatalogPermissions();
  const { page, limit, query } = catalogListParams(params, ["isActive"]);
  const result = useGetData<CatalogPage<Collection>>({
    queryKey: ["collections", query.toString()],
    url: `/admin/collections?${query}`,
  });
  const collections = result.data?.items ?? [];
  const meta = result.data?.meta;

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-accent">
            Catalog collections
          </p>
          <h1 className="admin-page-title">Collections</h1>
          <p className="admin-page-description">
            Curate storefront collections, product groups, thumbnails, and
            active state.
          </p>
        </div>
        {permissions.create && (
          <Link href="/admin/collections/create" className="admin-btn-primary">
            + Create Collection
          </Link>
        )}
      </div>

      <CatalogFilters
        searchPlaceholder="Search collection title or description"
        className="md:grid-cols-[minmax(0,1fr)_180px]"
        selects={[
          {
            name: "isActive",
            ariaLabel: "Collection status",
            options: [
              { value: "", label: "All status" },
              { value: "true", label: "Active" },
              { value: "false", label: "Inactive" },
            ],
          },
        ]}
      />

      {result.isPending || result.isError ? (
        <CatalogLoadState
          error={result.error}
          retry={() => void result.refetch()}
        />
      ) : collections.length === 0 && page <= (meta?.totalPages ?? 1) ? (
        <div className="admin-card py-12 text-center">
          <p className="text-gray-500">No collections found.</p>
          {permissions.create && (
            <Link
              href="/admin/collections/create"
              className="mt-2 inline-block text-accent"
            >
              Create your first collection
            </Link>
          )}
        </div>
      ) : (
        <>
          <div className="admin-table-card">
            <div className="overflow-x-auto">
              <table className="admin-table min-w-[1120px]">
                <thead className="admin-table-head">
                  <tr>
                    <th className="px-5 py-4">Collection</th>
                    <th className="px-5 py-4">Description</th>
                    <th className="px-5 py-4">Products</th>
                    <th className="px-5 py-4">Sort Order</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {collections.map((collection) => (
                    <CollectionTableRow
                      key={collection.id}
                      collection={collection}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <CatalogPagination
            currentPage={meta?.page ?? page}
            totalPages={meta?.totalPages ?? 1}
            totalEntries={meta?.total ?? collections.length}
            pageSize={meta?.limit ?? limit}
          />
        </>
      )}
    </div>
  );
}
