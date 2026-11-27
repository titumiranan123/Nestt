"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Clock3, ExternalLink, MapPin, Pencil, Phone, Plus, RefreshCw, Search, Store, Trash2, X } from "lucide-react";
import { useState } from "react";
import { deleteStore, getStoreDistricts, getStores, saveStore, storeDistrictsKey, storesKey, storeTypes, type StoreDraft, type StoreLocation } from "@/features/stores/api";
import { usePermission } from "@/hooks/use-permission";
import { confirmAdminAction } from "@/lib/admin-swal";
import { toastSuccess } from "@/lib/alert";
import { getErrorMessage } from "@/lib/api/errors";
import { StoreEditor, storeDraft } from "./StoreEditor";
import { StoreWorkbookDialog } from "./StoreWorkbookDialog";

const orangeButton = "inline-flex items-center justify-center gap-2 rounded-lg bg-secondary px-4 py-2.5 text-sm font-semibold text-gray-950 transition hover:bg-secondary/85 disabled:opacity-55";
const rowAction = "grid size-9 place-items-center rounded-lg text-gray-600 transition hover:bg-secondary/10 hover:text-orange-800 focus-visible:outline-2 focus-visible:outline-secondary disabled:opacity-50";

function StoreTypeBadge({ store }: { store: StoreLocation }) {
  return <span className="inline-flex w-fit rounded-md border border-secondary/25 bg-secondary/10 px-2 py-1 text-[11px] font-semibold tracking-wide text-orange-900">{storeTypes[store.type]}</span>;
}

function StoreRow({ store, selected, pending, onSelect, onEdit, onDelete }: {
  store: StoreLocation;
  selected: boolean;
  pending: boolean;
  onSelect: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  return (
    <article className={`min-w-0 rounded-lg border p-4 transition ${selected ? "border-secondary/55 bg-secondary/5" : "border-line bg-white hover:border-secondary/35"}`}>
      <button className="block w-full min-w-0 rounded text-left focus-visible:outline-2 focus-visible:outline-secondary" type="button" onClick={onSelect} aria-pressed={selected}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <StoreTypeBadge store={store} />
            <h3 className="mt-2 break-words font-semibold text-gray-950">{store.title}</h3>
          </div>
          <span className={`mt-1 size-2 shrink-0 rounded-full ${store.isActive ? "bg-green-600" : "bg-gray-400"}`} title={store.isActive ? "Active" : "Inactive"}>
            <span className="sr-only">{store.isActive ? "Active" : "Inactive"}</span>
          </span>
        </div>
        <p className="mt-2 flex gap-2 text-xs leading-5 text-gray-700">
          <MapPin size={15} className="mt-0.5 shrink-0 text-orange-800" /><span className="min-w-0 break-words">{store.location}</span>
        </p>
      </button>
      <div className="mt-3 flex min-h-9 items-center justify-between gap-3 border-t border-line pt-2">
        <span className="min-w-0 break-words text-xs text-gray-600">{store.district.name} · {store.number || "No phone"}</span>
        <div className="flex shrink-0 gap-1">
          {onEdit && <button type="button" className={rowAction} aria-label={`Edit ${store.title}`} disabled={pending} onClick={onEdit}><Pencil size={15} /></button>}
          {onDelete && <button type="button" className={`${rowAction} text-red-600 hover:bg-red-50 hover:text-red-700`} aria-label={`Delete ${store.title}`} disabled={pending} onClick={onDelete}><Trash2 size={15} /></button>}
        </div>
      </div>
    </article>
  );
}

function StorePreview({ store }: { store?: StoreLocation }) {
  const mapQuery = store && (store.latitude == null || store.longitude == null
    ? `${store.location}, ${store.district.name}, Bangladesh`
    : `${store.latitude},${store.longitude}`);
  const embedUrl = store && (store.mapEmbedUrl || `https://maps.google.com/maps?q=${encodeURIComponent(mapQuery ?? "")}&output=embed`);
  return (
    <section className="min-w-0 bg-slate-50 p-4 sm:p-5" aria-labelledby="store-preview-title">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="store-preview-title" className="text-sm font-semibold text-gray-950">Storefront preview</h2>
          <p className="mt-1 text-xs text-gray-600">Location details shown on the public showroom finder.</p>
        </div>
        {store && <span className={`admin-badge ${store.isActive ? "bg-green-50 text-green-800" : "bg-slate-200 text-slate-700"}`}>{store.isActive ? "Live" : "Hidden"}</span>}
      </div>
      {store ? (
        <div className="mt-5 overflow-hidden rounded-xl border border-line bg-white shadow-sm">
          <div className="border-b border-line p-5">
            <StoreTypeBadge store={store} />
            <h3 className="mt-3 break-words text-xl font-semibold tracking-tight text-gray-950">{store.title}</h3>
            <p className="mt-2 flex gap-2 text-sm leading-6 text-gray-700"><MapPin size={16} className="mt-1 shrink-0 text-orange-800" /><span className="min-w-0 break-words">{store.location}</span></p>
            {(store.number || store.openCloseRange) && (
              <div className="mt-4 grid gap-3 text-xs text-gray-700 sm:grid-cols-2">
                {store.number && <span className="flex items-center gap-2"><Phone size={15} className="shrink-0 text-orange-800" />{store.number}</span>}
                {store.openCloseRange && <span className="flex items-center gap-2"><Clock3 size={15} className="shrink-0 text-orange-800" />{store.openCloseRange}</span>}
              </div>
            )}
            <a href={store.mapUrl} target="_blank" rel="noopener noreferrer" className={`${orangeButton} mt-5`}>
              Open in Google Maps <ExternalLink size={14} />
            </a>
          </div>
          <div className="p-3">
            <iframe key={store.id} title={`Map preview for ${store.title}`} src={embedUrl} loading="lazy"
              referrerPolicy="no-referrer" className="h-[340px] w-full rounded-lg border border-line bg-slate-50" />
          </div>
        </div>
      ) : (
        <div className="mt-5 grid min-h-72 place-items-center rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center lg:min-h-[490px]">
          <div>
            <MapPin className="mx-auto size-8 text-orange-800" />
            <h3 className="mt-3 text-sm font-semibold text-gray-950">Select a store to preview</h3>
            <p className="mx-auto mt-1 max-w-xs text-xs leading-5 text-gray-600">Choose a store to see its contact details, hours, and map.</p>
          </div>
        </div>
      )}
    </section>
  );
}

export function StoreLocationsManager() {
  const queryClient = useQueryClient();
  const canCreate = usePermission("website:create");
  const canEdit = usePermission("website:update");
  const canDelete = usePermission("website:delete");
  const storeQuery = useQuery({ queryKey: storesKey, queryFn: getStores, meta: { silent: true } });
  const districtQuery = useQuery({ queryKey: storeDistrictsKey, queryFn: getStoreDistricts, meta: { silent: true } });
  const stores = storeQuery.data ?? [];
  const districts = districtQuery.data ?? [];
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [district, setDistrict] = useState("");
  const [selectedId, setSelectedId] = useState<string>();
  const [draft, setDraft] = useState<StoreDraft>(storeDraft(""));
  const [editorOpen, setEditorOpen] = useState(false);

  const save = useMutation({
    mutationFn: saveStore,
    meta: { silent: true },
    onSuccess: async (store, submitted) => {
      setSearch("");
      setType("");
      setDistrict("");
      setSelectedId(store.id);
      setEditorOpen(false);
      await queryClient.invalidateQueries({ queryKey: storesKey });
      void toastSuccess(submitted.id ? "Store updated" : "Store created");
    },
  });
  const remove = useMutation({
    mutationFn: deleteStore,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: storesKey });
      void toastSuccess("Store deleted");
    },
  });

  const term = search.trim().toLowerCase();
  const filtered = stores.filter((store) =>
    (!type || type === store.type) && (!district || district === store.district.id) &&
    `${store.title} ${store.slug} ${store.location} ${store.district.name} ${store.number ?? ""} ${store.showroomCode ?? ""}`.toLowerCase().includes(term));
  const selected = filtered.find((store) => store.id === selectedId) ?? filtered[0];
  const metrics = [
    ["Active locations", stores.filter((store) => store.isActive).length],
    ["Districts covered", new Set(stores.map((store) => store.district.id)).size],
    ["Store types", new Set(stores.map((store) => store.type)).size],
    ["Map previews", stores.filter((store) => store.mapEmbedUrl || store.mapUrl).length],
  ] as const;

  function loadEditor(store?: StoreLocation) {
    save.reset();
    setDraft(storeDraft(districts[0]?.id ?? "", store));
    if (store) setSelectedId(store.id);
    setEditorOpen(true);
  }

  function refresh() {
    void storeQuery.refetch();
    void districtQuery.refetch();
  }

  async function confirmRemoval(store: StoreLocation) {
    const agreed = await confirmAdminAction("Delete this store location?", `${store.title} will be permanently removed from the store directory.`);
    if (agreed) remove.mutate(store.id);
  }

  const fetching = storeQuery.isFetching || districtQuery.isFetching;
  const pending = storeQuery.isPending || districtQuery.isPending;
  const error = storeQuery.error || districtQuery.error;

  return (
    <div className="space-y-5">
      <header className="admin-card overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-4 p-5 sm:p-6">
          <div>
            <p className="text-xs font-semibold text-orange-800">Website / Store</p>
            <h1 className="admin-page-title mt-1">Store</h1>
            <p className="admin-page-description">Manage your store locations, contact details, opening hours, and Google Maps previews.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={refresh} className="admin-btn-secondary" disabled={fetching}>
              <RefreshCw size={16} className={fetching ? "animate-spin" : undefined} /> Refresh
            </button>
            {canCreate && canEdit && <StoreWorkbookDialog onImported={(message) => {
              void queryClient.invalidateQueries({ queryKey: storesKey });
              void toastSuccess(message);
            }} />}
            {canCreate && <button type="button" className={orangeButton} onClick={() => loadEditor()} disabled={pending || !districts.length}>
              <Plus size={17} /> Add store
            </button>}
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-3 border-t border-line px-5 pb-5 pt-4 md:grid-cols-4 sm:px-6">
          {metrics.map(([label, value]) => <div key={label} className="rounded-lg border border-line bg-slate-50 px-4 py-3">
            <dt className="text-xs font-medium text-gray-600">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold tracking-tight text-gray-950">{storeQuery.data ? value : "—"}</dd>
          </div>)}
        </dl>
      </header>

      {error && <p role="alert" className="rounded-lg border border-red-100 bg-red-50 p-4 text-sm text-red-800">{getErrorMessage(error, "Unable to load stores.")}</p>}
      {!pending && !districts.length && !districtQuery.isError && <p role="status" className="rounded-lg border border-orange-200 bg-orange-50 p-4 text-sm text-orange-900">Add a district in Location Management before creating a store.</p>}

      <div className="admin-card grid min-w-0 overflow-hidden xl:grid-cols-[minmax(0,1.08fr)_minmax(355px,0.92fr)]">
        <section className="min-w-0 border-b border-line xl:border-b-0 xl:border-r" aria-label="Store locations">
          <div className="space-y-4 border-b border-line p-4 sm:p-5">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(120px,0.65fr)_minmax(120px,0.65fr)]">
              <label className="relative min-w-0">
                <span className="sr-only">Search stores</span>
                <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                <input type="search" className="admin-input pl-9" placeholder="Search store, address, district…" value={search} onChange={(event) => setSearch(event.target.value)} />
              </label>
              <select className="admin-input min-w-0" value={type} onChange={(event) => setType(event.target.value)} aria-label="Filter by store type">
                <option value="">All types</option>
                {Object.entries(storeTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
              <select className="admin-input min-w-0" value={district} onChange={(event) => setDistrict(event.target.value)} aria-label="Filter by district">
                <option value="">All districts</option>
                {districts.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
              </select>
            </div>
            <div className="flex items-center justify-between gap-3 text-xs text-gray-600">
              <span role="status">{filtered.length} of {stores.length} locations</span>
              {(search || type || district) && <button type="button" className="inline-flex items-center gap-1 font-semibold text-orange-800 hover:underline"
                onClick={() => { setSearch(""); setType(""); setDistrict(""); }}><X size={13} /> Clear filters</button>}
            </div>
          </div>
          <div className="max-h-[650px] space-y-3 overflow-y-auto p-4 sm:p-5">
            {pending ? <p className="py-12 text-center text-sm text-gray-600" role="status">Loading stores…</p>
              : filtered.length ? filtered.map((store) => <StoreRow key={store.id} store={store} selected={selected?.id === store.id}
                pending={remove.isPending && remove.variables === store.id}
                onSelect={() => setSelectedId(store.id)}
                onEdit={canEdit && districts.length ? () => loadEditor(store) : undefined}
                onDelete={canDelete ? () => void confirmRemoval(store) : undefined} />)
                : !storeQuery.isError && <div className="rounded-xl border border-dashed border-slate-300 px-6 py-14 text-center">
                  <Store className="mx-auto size-8 text-orange-800" />
                  <h3 className="mt-3 text-sm font-semibold text-gray-950">{stores.length ? "No stores match these filters" : "No store locations yet"}</h3>
                  <p className="mt-1 text-xs text-gray-600">{stores.length ? "Adjust the filters to find a store." : "Locations you add will appear here."}</p>
                  {canCreate && !!districts.length && <button type="button" onClick={() => loadEditor()} className="mt-4 text-sm font-semibold text-orange-800 hover:underline">Add store location</button>}
                </div>}
          </div>
        </section>
        <StorePreview store={selected} />
      </div>
      <StoreEditor open={editorOpen} draft={draft} districts={districts} saving={save.isPending} onChange={setDraft}
        error={save.error ? getErrorMessage(save.error, "Unable to save the store.") : undefined}
        onClose={() => { if (!save.isPending) setEditorOpen(false); }} onSave={() => save.mutate(draft)} />
    </div>
  );
}
