import { apiClient } from "@/lib/api/client";

export type CatalogPage<T> = {
  items: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};

export type CatalogMethod = "POST" | "PATCH" | "DELETE";

export function catalogRequest<T>(
  method: CatalogMethod,
  path: string,
  input?: unknown,
) {
  return apiClient<T>(path, {
    method,
    ...(input === undefined
      ? {}
      : {
          body: JSON.stringify(input),
          headers: { "content-type": "application/json" },
        }),
  });
}

export function catalogImageSrc(url: string) {
  return url.startsWith("/media/") ? `/api/bff${url}` : url;
}

export type BundleCategoryOption = {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
};

export async function listBundleCategoryOptions(signal: AbortSignal) {
  const list = (page: number) =>
    apiClient<CatalogPage<BundleCategoryOption>>(
      `/admin/bundle-categories?limit=100&page=${page}`,
      { signal },
    );
  const { items, meta } = await list(1);
  for (let page = 2; page <= meta.totalPages; page += 1) {
    items.push(...(await list(page)).items);
  }
  return items;
}
