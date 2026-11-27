import type { CatalogRecord } from "@/lib/catalog-demo-data";

import { TextAreaField } from "./TextAreaField";

import ImageUploader from "@/components/admin/shared/ImageUploader";

export function BrandFields({ form, onChange, onUploadPending }: { form: CatalogRecord; onChange: (key: keyof CatalogRecord, value: string | boolean | number) => void; onUploadPending: (pending: boolean) => void }) {
  return <section className="space-y-4 border-t border-gray-100 pt-5"><div><h3 className="text-sm font-bold text-gray-900">Brand profile</h3><p className="mt-1 text-xs text-gray-500">Tell customers about this brand and its storefront identity.</p></div><TextAreaField id="brand-description" title="Description" value={form.description ?? ""} onChange={(value) => onChange("description", value)} placeholder="Tell customers about this brand..." rows={3}/><div><p className="mb-2 text-sm font-medium text-gray-700">Brand logo</p><ImageUploader title="brand logo" value={form.logo ?? ""} onChange={(value) => onChange("logo", value)} onPendingChange={onUploadPending} showUrl={false} /></div></section>;
}
