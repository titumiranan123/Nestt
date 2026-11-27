import { apiClient, apiDownload } from "@/lib/api/client";

export const storeTypes = {
  NESTT_SHOWROOM: "Nestt Showroom",
  FLAGSHIP_STORE: "Flagship Store",
  AUTHORIZED_DEALER: "Authorized Dealer",
  SERVICE_CENTRE: "Service Centre",
} as const;

export type StoreType = keyof typeof storeTypes;
export type StoreDistrict = { id: string; name: string; division: { id: string; name: string } };

export type StoreLocation = {
  id: string;
  type: StoreType;
  title: string;
  slug: string;
  showroomCode: string | null;
  email: string | null;
  district: StoreDistrict;
  location: string;
  number: string | null;
  openCloseRange: string | null;
  mapUrl: string;
  mapEmbedUrl: string | null;
  latitude: number | null;
  longitude: number | null;
  sortOrder: number;
  isActive: boolean;
};

export type StoreDraft = {
  id?: string;
  type: StoreType;
  title: string;
  slug: string;
  showroomCode: string;
  email: string;
  districtId: string;
  location: string;
  number: string;
  openCloseRange: string;
  mapUrl: string;
  mapEmbedUrl: string;
  latitude: string;
  longitude: string;
  sortOrder: string;
  isActive: boolean;
};

export type ImportPreview = {
  total: number;
  create: number;
  update: number;
  errors: { row: number; message: string }[];
  rows: { row: number; slug: string; title: string; action: "create" | "update" }[];
};

const base = "/admin/store-locations";
const workbookMime = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export const storesKey = ["admin-store-locations"] as const;
export const storeDistrictsKey = ["admin-store-districts"] as const;
export const getStores = ({ signal }: { signal: AbortSignal }) => apiClient<StoreLocation[]>(base, { signal });
export const getStoreDistricts = ({ signal }: { signal: AbortSignal }) => apiClient<StoreDistrict[]>(`${base}/district-options`, { signal });

export function saveStore(draft: StoreDraft) {
  const { id, latitude, longitude, sortOrder, ...fields } = draft;
  return apiClient<StoreLocation>(id ? `${base}/${id}` : base, {
    method: id ? "PUT" : "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      ...fields,
      latitude: latitude === "" ? null : Number(latitude),
      longitude: longitude === "" ? null : Number(longitude),
      sortOrder: sortOrder === "" ? 0 : Number(sortOrder),
    }),
  });
}

export const deleteStore = (id: string) => apiClient<void>(`${base}/${id}`, { method: "DELETE" });
export const downloadStoreWorkbook = (kind: "template" | "export") => apiDownload(`${base}/import/${kind}`, workbookMime);

function uploadWorkbook<T>(file: File, action: "preview" | "apply") {
  const body = new FormData();
  body.append("file", file);
  return apiClient<T>(`${base}/import/${action}`, { method: "POST", body });
}

export const previewStoreWorkbook = (file: File) => uploadWorkbook<ImportPreview>(file, "preview");
export const applyStoreWorkbook = (file: File) =>
  uploadWorkbook<{ total: number; created: number; updated: number }>(file, "apply");
