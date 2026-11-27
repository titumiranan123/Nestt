"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { TablePagination } from "@/components/admin/shared/TablePagination";
import { useDebounce } from "@/features/catalog-groups/hooks";
import { getErrorMessage } from "@/lib/api/errors";

type Filter = {
  name: string;
  ariaLabel: string;
  options: { value: string; label: string }[];
};

function setParams(values: Record<string, string>) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(values)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  window.history.replaceState(null, "", url);
}

export function CatalogFilters({
  searchPlaceholder,
  selects,
  className = "",
}: {
  searchPlaceholder: string;
  selects: Filter[];
  className?: string;
}) {
  const params = useSearchParams();
  const searchParam = params.get("search") ?? "";
  const [search, setSearch] = useState(searchParam);
  const debounced = useDebounce(search, 300);
  useEffect(() => {
    const next = debounced.trim();
    if (
      (new URLSearchParams(window.location.search).get("search") ?? "") !== next
    ) {
      setParams({ search: next, page: "" });
    }
  }, [debounced]);

  return (
    <div className={`admin-toolbar ${className}`}>
      <label className="relative block">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
        <input
          className="admin-input pl-10"
          aria-label={searchPlaceholder}
          placeholder={searchPlaceholder}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </label>
      {selects.map(({ name, ariaLabel, options }) => (
        <select
          key={name}
          className="admin-input"
          aria-label={ariaLabel}
          value={params.get(name) ?? ""}
          onChange={(event) =>
            setParams({ [name]: event.target.value, page: "" })
          }
        >
          {options.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      ))}
    </div>
  );
}

export function CatalogPagination({
  currentPage,
  totalPages,
  totalEntries,
  pageSize,
}: {
  currentPage: number;
  totalPages: number;
  totalEntries: number;
  pageSize: number;
}) {
  useEffect(() => {
    if (currentPage > totalPages) setParams({ page: String(totalPages) });
  }, [currentPage, totalPages]);

  return (
    <TablePagination
      page={currentPage}
      pageCount={totalPages}
      total={totalEntries}
      pageSize={pageSize}
      itemLabel="entries"
      onPage={(page) => setParams({ page: String(page) })}
    />
  );
}

export function CatalogLoadState({
  error,
  retry,
}: {
  error?: Error | null;
  retry?: () => void;
}) {
  return (
    <div
      className="admin-card space-y-3 p-8 text-center text-sm text-gray-600"
      role={error ? "alert" : "status"}
    >
      <p>{error ? getErrorMessage(error) : "Loading…"}</p>
      {error && retry && (
        <button className="admin-btn-secondary" onClick={retry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function catalogListParams(params: URLSearchParams, flags: string[]) {
  const rawPage = Number(params.get("page"));
  const page =
    Number.isInteger(rawPage) && rawPage > 0 && rawPage <= 1_000_000
      ? rawPage
      : 1;
  const query = new URLSearchParams({ page: String(page), limit: "12" });
  const search = params.get("search")?.trim().slice(0, 255);
  if (search) query.set("search", search);
  for (const flag of flags) {
    const value = params.get(flag);
    if (value === "true" || value === "false") query.set(flag, value);
  }
  return { page, limit: 12, query };
}
