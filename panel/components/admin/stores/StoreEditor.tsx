"use client";

import { RefreshCw } from "lucide-react";
import type { ReactNode } from "react";
import AdminDrawer from "@/components/admin/AdminDrawer";
import { storeTypes, type StoreDistrict, type StoreDraft, type StoreLocation, type StoreType } from "@/features/stores/api";

export function storeDraft(districtId: string, store?: StoreLocation): StoreDraft {
  return {
    id: store?.id,
    type: store?.type ?? "NESTT_SHOWROOM",
    title: store?.title ?? "",
    slug: store?.slug ?? "",
    showroomCode: store?.showroomCode ?? "",
    email: store?.email ?? "",
    districtId: store?.district.id ?? districtId,
    location: store?.location ?? "",
    number: store?.number ?? "",
    openCloseRange: store?.openCloseRange ?? "",
    mapUrl: store?.mapUrl ?? "",
    mapEmbedUrl: store?.mapEmbedUrl ?? "",
    latitude: store?.latitude?.toString() ?? "",
    longitude: store?.longitude?.toString() ?? "",
    sortOrder: store?.sortOrder.toString() ?? "0",
    isActive: store?.isActive ?? true,
  };
}

function slugify(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function Field({ label, children, required }: { label: string; children: ReactNode; required?: boolean }) {
  return (
    <label className="block space-y-2">
      <span className="block text-sm font-medium text-gray-700">{label}{required && <span aria-hidden="true" className="ml-1 text-orange-800">*</span>}</span>
      {children}
    </label>
  );
}

export function StoreEditor({ open, draft, districts, saving, error, onChange, onClose, onSave }: {
  open: boolean;
  draft: StoreDraft;
  districts: StoreDistrict[];
  saving: boolean;
  error?: string;
  onChange: (draft: StoreDraft) => void;
  onClose: () => void;
  onSave: () => void;
}) {
  function update<K extends keyof StoreDraft>(key: K, value: StoreDraft[K]) {
    onChange({ ...draft, [key]: value });
  }

  return (
    <AdminDrawer open={open} title={draft.id ? "Edit store location" : "Add store location"} widthClassName="max-w-2xl"
      description="Update the details customers see in the public showroom locator." onClose={onClose}>
      <form className="p-5 sm:p-6" onSubmit={(event) => { event.preventDefault(); onSave(); }}>
        <fieldset className="min-w-0 space-y-5 disabled:opacity-70" disabled={saving}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Store type">
              <select className="admin-input" value={draft.type} onChange={(event) => update("type", event.target.value as StoreType)}>
                {Object.entries(storeTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </Field>
            <Field label="District" required>
              <select className="admin-input" value={draft.districtId} onChange={(event) => update("districtId", event.target.value)} required>
                <option value="">Select district</option>
                {districts.map((district) => <option key={district.id} value={district.id}>{district.name} · {district.division.name}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Title" required>
            <input className="admin-input" value={draft.title} required maxLength={180} placeholder="Nestt Showroom – Gulshan"
              onChange={(event) => {
                const title = event.target.value;
                const slug = !draft.id && draft.slug === slugify(draft.title) ? slugify(title) : draft.slug;
                onChange({ ...draft, title, slug });
              }} />
          </Field>
          <Field label="Slug" required>
            <input className="admin-input" value={draft.slug} onChange={(event) => update("slug", event.target.value.toLowerCase().trim())}
              required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={200} placeholder="nestt-showroom-gulshan" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Showroom code">
              <input className="admin-input" value={draft.showroomCode} onChange={(event) => update("showroomCode", event.target.value.toUpperCase())}
                pattern="[A-Z0-9_\-]*" maxLength={40} placeholder="DHK-001" />
            </Field>
            <Field label="Showroom email">
              <input className="admin-input" type="email" value={draft.email} onChange={(event) => update("email", event.target.value)}
                maxLength={255} placeholder="showroom@example.com" />
            </Field>
          </div>
          <Field label="Address" required>
            <textarea className="admin-textarea min-h-24 resize-y" value={draft.location} onChange={(event) => update("location", event.target.value)}
              required maxLength={2000} placeholder="Street, area, city, postal code" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Phone number">
              <input className="admin-input" type="tel" value={draft.number} onChange={(event) => update("number", event.target.value)}
                maxLength={30} placeholder="+880…" />
            </Field>
            <Field label="Opening hours">
              <input className="admin-input" value={draft.openCloseRange} onChange={(event) => update("openCloseRange", event.target.value)}
                maxLength={180} placeholder="10:00 AM – 8:00 PM" />
            </Field>
          </div>
          <Field label="Google Maps URL" required>
            <input className="admin-input" type="url" value={draft.mapUrl} onChange={(event) => update("mapUrl", event.target.value)}
              required maxLength={2000} placeholder="https://maps.app.goo.gl/…" />
          </Field>
          <Field label="Google Maps embed URL">
            <input className="admin-input" type="url" value={draft.mapEmbedUrl} onChange={(event) => update("mapEmbedUrl", event.target.value)}
              maxLength={2000} placeholder="https://www.google.com/maps/embed?pb=…" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Latitude">
              <input className="admin-input" type="number" step="any" min="-90" max="90" required={draft.longitude !== ""}
                value={draft.latitude} onChange={(event) => update("latitude", event.target.value)} placeholder="23.7508" />
            </Field>
            <Field label="Longitude">
              <input className="admin-input" type="number" step="any" min="-180" max="180" required={draft.latitude !== ""}
                value={draft.longitude} onChange={(event) => update("longitude", event.target.value)} placeholder="90.4147" />
            </Field>
            <Field label="Sort order">
              <input className="admin-input" type="number" min="0" max="999999" value={draft.sortOrder} onChange={(event) => update("sortOrder", event.target.value)} />
            </Field>
          </div>
          <label className="flex items-center gap-3 rounded-lg border border-line bg-slate-50 px-3 py-3 text-sm font-medium text-gray-800">
            <input className="size-4 accent-secondary" type="checkbox" checked={draft.isActive} onChange={(event) => update("isActive", event.target.checked)} />
            Visible on public store page
          </label>
        </fieldset>
        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        <div className="mt-5 flex justify-end gap-2 border-t border-line pt-5">
          <button className="admin-btn-secondary" type="button" disabled={saving} onClick={onClose}>Cancel</button>
          <button className="inline-flex items-center gap-2 rounded-lg bg-secondary px-4 py-2.5 text-sm font-semibold text-gray-950 hover:bg-secondary/85 disabled:opacity-60"
            type="submit" disabled={saving || !districts.length}>
            {saving && <RefreshCw size={15} className="animate-spin" />}
            {saving ? "Saving…" : draft.id ? "Save changes" : "Create store"}
          </button>
        </div>
      </form>
    </AdminDrawer>
  );
}
