import { apiClient, apiDownload } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { CatalogRecord } from "@/lib/catalog-demo-data";
import type { DemoAuditLog } from "@/lib/admin-operations-demo";
import type { DemoNotification } from "@/lib/admin-tools-demo";
import type { DemoBackup } from "@/lib/admin-operations-demo";

export type BrandInput = { name: string; slug: string; description: string | null; logo: string | null; verified: boolean; isPublished: boolean; metaTitle: string | null; metaDescription: string | null; metaKeywords: string };
type BrandResponse = Omit<CatalogRecord, "metaKeywords"> & { _count?: { products: number }; productCount?: number; metaKeywords?: string[] };
const mapBrand = (brand: BrandResponse): CatalogRecord => ({ ...brand, productCount: brand.productCount ?? brand._count?.products ?? 0, metaKeywords: Array.isArray(brand.metaKeywords) ? brand.metaKeywords.join(", ") : brand.metaKeywords ?? "" });
export const brandApi = {
  list: async (signal?: AbortSignal) => (await apiClient<BrandResponse[]>(endpoints.brands.list, { signal })).map(mapBrand),
  create: async (input: BrandInput) => mapBrand(await apiClient<BrandResponse>(endpoints.brands.list, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...input, metaKeywords: String(input.metaKeywords ?? "").split(",").map((word) => word.trim()).filter(Boolean) }) })),
  update: async (id: string, input: BrandInput) => mapBrand(await apiClient<BrandResponse>(endpoints.brands.item(id), { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...input, metaKeywords: String(input.metaKeywords ?? "").split(",").map((word) => word.trim()).filter(Boolean) }) })),
  reorder: (id: string, targetId: string, position: "before" | "after") => apiClient<{ success: boolean }>(`${endpoints.brands.item(id)}/reorder`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ targetId, position }) }),
  remove: (id: string) => apiClient<{ id: string; deleted: boolean }>(endpoints.brands.item(id), { method: "DELETE" }),
};

export const notificationApi = {
  list: (params: { page: number; limit: number; filter: "all" | "read" | "unread" }, signal?: AbortSignal) => apiClient<{ items: DemoNotification[]; total: number; unread: number; allTotal: number; page: number; limit: number }>(`${endpoints.adminTools.notifications}?${new URLSearchParams({ page: String(params.page), limit: String(params.limit), filter: params.filter })}`, { signal }),
  read: (id: string) => apiClient(endpoints.adminTools.notificationRead(id), { method: "PATCH" }),
  readAll: () => apiClient(endpoints.adminTools.notificationsReadAll, { method: "PATCH" }),
};
export type AuditLogPage = { items: DemoAuditLog[]; total: number; page: number; limit: number; stats: { total: number; actors: number; successful: number; failed: number } };
export const auditLogApi = { list: (params: { page: number; limit: number; search: string; actor: string; status: string }, signal?: AbortSignal) => apiClient<AuditLogPage>(`${endpoints.adminTools.auditLogs}?${new URLSearchParams({ ...params, page: String(params.page), limit: String(params.limit) })}`, { signal }) };
export type BackupRecord = DemoBackup & { error?: string; sizeBytes?: number | null };
export const backupApi = {
  list: (signal?: AbortSignal) => apiClient<BackupRecord[]>(endpoints.adminTools.backups, { signal }),
  create: () => apiClient<BackupRecord>(endpoints.adminTools.backups, { method: "POST" }),
  download: (id: string) => apiDownload(endpoints.adminTools.backupDownload(id)),
};
