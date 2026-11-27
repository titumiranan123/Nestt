"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Film, Trash2 } from "lucide-react";
import { TablePagination } from "@/components/admin/shared/TablePagination";
import type { MediaKind } from "@/features/media/api";
import { useMediaLibrary, type useDeleteMedia } from "@/features/media/hooks";
import { usePermission } from "@/hooks/use-permission";
import { getErrorMessage } from "@/lib/api/errors";

export function MediaLibrary({
  kind,
  uploading,
  deletion,
}: {
  kind: MediaKind;
  uploading: boolean;
  deletion: ReturnType<typeof useDeleteMedia>;
}) {
  const [page, setPage] = useState(1);
  const canRead = usePermission("website:read");
  const library = useMediaLibrary(kind, page, canRead);
  const data = library.data;
  const pageCount = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : undefined;
  const isImage = kind === "IMAGE";
  const label = isImage ? "images" : "videos";

  useEffect(() => {
    if (pageCount !== undefined && page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  if (!canRead) return null;

  return (
    <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
      <h2 className="border-b border-gray-100 px-5 py-4 text-sm font-bold text-gray-900">Uploaded {label}</h2>
      {library.isError ? (
        <div className="flex flex-wrap items-center gap-3 p-5 text-sm text-gray-600">
          <p role="alert">{getErrorMessage(library.error, `Could not load uploaded ${label}.`)}</p>
          <button type="button" onClick={() => void library.refetch()} className="admin-btn-secondary">
            Try again
          </button>
        </div>
      ) : library.isPending || (pageCount !== undefined && page > pageCount) ? (
        <p role="status" className="p-5 text-sm text-gray-500">Loading uploaded {label}…</p>
      ) : data?.items.length ? (
        <ul className="divide-y divide-gray-100">
          {data.items.map((file) => {
            const url = `/api/bff${file.path}`;
            return (
              <li key={file.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <div className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-brand-soft text-brand">
                  {isImage ? (
                    <img src={url} alt="" loading="lazy" className="size-full object-cover" />
                  ) : <Film size={19} aria-hidden />}
                </div>
                <div className="min-w-0 flex-[1_1_9rem]">
                  <p title={file.name} className="truncate text-sm font-semibold text-gray-800">{file.name}</p>
                  <p className="text-xs text-gray-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                </div>
                <div className="ml-auto flex items-center gap-2">
                  <a href={url} target="_blank" rel="noreferrer" aria-label={`Open ${file.name}`} className="admin-btn-secondary">
                    <ExternalLink size={14} aria-hidden /> Open
                  </a>
                  {deletion.canDelete && (
                    <button
                      type="button"
                      aria-label={`Delete ${file.name}`}
                      disabled={uploading || !!deletion.deletingId || library.isFetching}
                      onClick={() => void deletion.confirmDelete(file.id, file.name)}
                      className="admin-btn-secondary text-red-700 hover:border-red-200 hover:bg-red-50"
                    >
                      <Trash2 size={14} aria-hidden />
                      {deletion.deletingId === file.id ? "Deleting…" : "Delete"}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="p-5 text-sm text-gray-500">No uploaded {label} yet.</p>
      )}
      {!library.isError && data && pageCount && page <= pageCount && (
        <TablePagination
          total={data.total}
          page={data.page}
          pageSize={data.pageSize}
          pageCount={pageCount}
          itemLabel={label}
          onPage={setPage}
          hideWhenSinglePage
        />
      )}
    </section>
  );
}
