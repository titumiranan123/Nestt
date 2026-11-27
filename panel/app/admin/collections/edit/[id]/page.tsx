"use client";

import Link from "next/link";
import { use } from "react";
import { CatalogLoadState } from "@/components/admin/catalog-groups/CatalogListControls";
import { useGetData } from "@/features/catalog-groups/hooks";
import CollectionEditorTabs, {
  type Collection,
} from "../../Collectioneditortabs";

export default function EditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const result = useGetData<Collection>({
    queryKey: ["collections", id],
    url: `/admin/collections/${encodeURIComponent(id)}`,
  });
  if (!result.data) {
    return (
      <div className="space-y-4">
        <CatalogLoadState
          error={result.error}
          retry={() => void result.refetch()}
        />
        <Link className="admin-btn-secondary" href="/admin/collections">
          Back to collections
        </Link>
      </div>
    );
  }
  return <CollectionEditorTabs key={id} initialData={result.data} />;
}
