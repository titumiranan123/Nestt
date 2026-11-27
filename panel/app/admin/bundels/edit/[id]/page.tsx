"use client";

import Link from "next/link";
import { use } from "react";
import { CatalogLoadState } from "@/components/admin/catalog-groups/CatalogListControls";
import { useGetData } from "@/features/catalog-groups/hooks";
import CreateBundleForm, { type BundleFormData } from "../../CreateBundelFrom";

export default function EditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const result = useGetData<BundleFormData>({
    queryKey: ["bundles", id],
    url: `/admin/bundles/${encodeURIComponent(id)}`,
  });
  if (!result.data) {
    return (
      <div className="space-y-4">
        <CatalogLoadState
          error={result.error}
          retry={() => void result.refetch()}
        />
        <Link className="admin-btn-secondary" href="/admin/bundels">
          Back to bundles
        </Link>
      </div>
    );
  }
  return <CreateBundleForm key={id} initialData={result.data} />;
}
