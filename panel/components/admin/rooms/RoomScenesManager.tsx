"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Archive, ArrowLeft, Box, CheckCircle2, CircleHelp, Eye, FileBox, ImagePlus, LayoutGrid, Pencil, Plus, RefreshCw, Search, Trash2, UploadCloud, X } from "lucide-react";
import { apiClient } from "@/lib/api/client";
import { getErrorMessage } from "@/lib/api/errors";
import { confirmAdminAction } from "@/lib/admin-swal";
import { mediaApi, mediaImageSrc } from "@/features/media/api";
import { usePermission } from "@/hooks/use-permission";

type Status = "DRAFT" | "PUBLISHED" | "ARCHIVED";
type Category = "LIVING_ROOM" | "BEDROOM" | "OFFICE" | "DINING" | "OTHER";
type Level = "EMPTY" | "SEMI_FURNISHED" | "FULLY_FURNISHED";
type Item = { productVariantId: string; positionX: number; positionY: number; positionZ: number; rotationY: number };
type Room = { id?: string; name: string; slug: string; description: string | null; category: Category; furnishingLevel: Level; status: Status; interiorModelUrl: string | null; thumbnailUrl: string | null; widthM: number; lengthM: number; heightM: number; sortOrder: number; sceneConfig: { version: 1; camera?: { position: [number, number, number]; target: [number, number, number] } } | null; items: Item[]; updatedAt?: string };
type Asset = { variantId: string; name: string; variantName: string };
const categories: Record<Category, string> = { LIVING_ROOM: "Living room", BEDROOM: "Bedroom", OFFICE: "Office", DINING: "Dining", OTHER: "Other" };
const levels: Record<Level, string> = { EMPTY: "Empty", SEMI_FURNISHED: "Semi-furnished", FULLY_FURNISHED: "Fully furnished" };
const statusLabels: Record<Status, string> = { DRAFT: "Draft", PUBLISHED: "Published", ARCHIVED: "Archived" };
const blank = (): Room => ({ name: "", slug: "", description: null, category: "LIVING_ROOM", furnishingLevel: "FULLY_FURNISHED", status: "DRAFT", interiorModelUrl: null, thumbnailUrl: null, widthM: 5, lengthM: 4, heightM: 2.8, sortOrder: 0, sceneConfig: null, items: [] });
const field = "w-full rounded-lg border border-[#e1e3e6] bg-white px-3.5 py-2.5 text-sm text-[#25282d] outline-none transition focus:border-[#ef6b39] focus:ring-2 focus:ring-orange-100";
const label = "mb-1.5 block text-sm font-semibold text-[#34363a]";
const secondary = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-[#e2e3e5] bg-white px-4 text-sm font-semibold text-[#3d4044] transition hover:bg-[#f7f7f7] disabled:cursor-not-allowed disabled:opacity-50";
const primary = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#f15a22] px-4 text-sm font-semibold text-white transition hover:bg-[#d84b18] disabled:cursor-not-allowed disabled:opacity-50";
const slugify = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 120);
const editable = (room: Room): Room => ({ id: room.id, name: room.name, slug: room.slug, description: room.description, category: room.category, furnishingLevel: room.furnishingLevel, status: room.status, interiorModelUrl: room.interiorModelUrl, thumbnailUrl: room.thumbnailUrl, widthM: room.widthM, lengthM: room.lengthM, heightM: room.heightM, sortOrder: room.sortOrder, sceneConfig: room.sceneConfig, items: room.items.map(({ productVariantId, positionX, positionY, positionZ, rotationY }) => ({ productVariantId, positionX, positionY, positionZ, rotationY })) });

function StatusBadge({ status }: { status: Status }) {
  const color = status === "PUBLISHED" ? "bg-[#e7f7ec] text-[#23804a]" : status === "ARCHIVED" ? "bg-[#f0f1f2] text-[#74787e]" : "bg-[#fff4e1] text-[#a76a12]";
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${color}`}><span className="size-1.5 rounded-full bg-current" />{statusLabels[status]}</span>;
}

function validate(room: Room) {
  if (!room.name.trim()) return "Enter a room name.";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(room.slug)) return "Enter a valid slug using lowercase letters, numbers, and hyphens.";
  if (![room.widthM, room.lengthM].every(n => Number.isFinite(n) && n >= 1 && n <= 8) || !Number.isFinite(room.heightM) || room.heightM < 2 || room.heightM > 4) return "Room width and length must be 1–8 m, and height must be 2–4 m.";
  if (!Number.isInteger(room.sortOrder) || room.sortOrder < 0 || room.sortOrder > 999999) return "Display order must be a whole number between 0 and 999999.";
  if (room.furnishingLevel === "EMPTY" && room.items.length) return "Remove the furniture items before selecting an empty room.";
  if (room.items.some(i => !i.productVariantId || ![i.positionX, i.positionY, i.positionZ, i.rotationY].every(Number.isFinite))) return "Choose a product and valid coordinates for every furniture item.";
  if (room.status === "PUBLISHED" && (!room.interiorModelUrl || !room.thumbnailUrl)) return "Upload an interior model and thumbnail before publishing.";
  if (room.status === "PUBLISHED" && room.furnishingLevel !== "EMPTY" && !room.items.length) return "Add at least one furniture item before publishing a furnished room.";
  return "";
}

export function RoomScenesManager() {
  const canCreate = usePermission("website:create"), canUpdate = usePermission("website:update"), canDelete = usePermission("website:delete");
  const [rooms, setRooms] = useState<Room[]>([]), [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true), [assetError, setAssetError] = useState(""), [error, setError] = useState(""), [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false), [uploading, setUploading] = useState<"model" | "image" | null>(null);
  const [view, setView] = useState<"list" | "form">("list"), [form, setForm] = useState<Room>(blank), [slugEdited, setSlugEdited] = useState(false);
  const [search, setSearch] = useState(""), [statusFilter, setStatusFilter] = useState("ALL"), [categoryFilter, setCategoryFilter] = useState("ALL");

  const refresh = useCallback(async () => {
    setLoading(true); setError("");
    try { setRooms(await apiClient<Room[]>("/admin/room-scenes")); }
    catch (e) { setError(getErrorMessage(e, "Could not load rooms.")); }
    finally { setLoading(false); }
  }, []);
  const loadAssets = useCallback(async () => {
    try { setAssets(await apiClient<Asset[]>("/ar/catalog")); setAssetError(""); }
    catch { setAssetError("Furniture could not be loaded. Try again before adding items."); }
  }, []);
  useEffect(() => { void refresh(); void loadAssets(); }, [refresh, loadAssets]);
  const visible = useMemo(() => rooms.filter(room => (statusFilter === "ALL" || room.status === statusFilter) && (categoryFilter === "ALL" || room.category === categoryFilter) && `${room.name} ${room.slug}`.toLowerCase().includes(search.trim().toLowerCase())), [rooms, statusFilter, categoryFilter, search]);
  const change = <K extends keyof Room>(key: K, value: Room[K]) => setForm(current => ({ ...current, [key]: value }));
  const openCreate = () => { setForm(blank()); setSlugEdited(false); setError(""); setNotice(""); setView("form"); };
  const openEdit = (room: Room) => { setForm(editable(room)); setSlugEdited(true); setError(""); setNotice(""); setView("form"); };
  const leaveForm = () => { setError(""); setView("list"); };

  async function upload(kind: "model" | "image", file?: File) {
    if (!file) return;
    if (kind === "model" && (!file.name.toLowerCase().endsWith(".glb") || file.size > 20 * 1024 * 1024)) { setError("Choose a GLB file no larger than 20 MB."); return; }
    setUploading(kind); setError("");
    try {
      if (kind === "model") {
        const body = new FormData(); body.set("file", file);
        const result = await apiClient<{ path: string }>(`/admin/room-scenes/model-uploads/${crypto.randomUUID()}`, { method: "POST", body });
        change("interiorModelUrl", result.path);
      } else {
        const result = await mediaApi.uploadImage({ id: crypto.randomUUID(), file, primary: true, batchId: crypto.randomUUID(), position: 0 });
        change("thumbnailUrl", result.path);
      }
    } catch (e) { setError(getErrorMessage(e, "Upload failed.")); }
    finally { setUploading(null); }
  }

  async function persist(room: Room) {
    const message = validate(room);
    if (message) { setError(message); return false; }
    setBusy(true); setError(""); setNotice("");
    try {
      const { id, updatedAt: _updatedAt, ...data } = editable(room);
      await apiClient(`/admin/room-scenes${id ? `/${id}` : ""}`, { method: id ? "PUT" : "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });
      await refresh(); setNotice(id ? "Room updated successfully." : "Room created successfully."); setView("list"); return true;
    } catch (e) { setError(getErrorMessage(e, "Unable to save the room.")); return false; }
    finally { setBusy(false); }
  }
  async function changeStatus(room: Room, status: Status) { await persist({ ...editable(room), status }); }
  async function remove(room: Room) {
    if (!room.id || !await confirmAdminAction("Delete this room?", `${room.name} and its furniture placements will be permanently removed.`)) return;
    setBusy(true); setError("");
    try { await apiClient(`/admin/room-scenes/${room.id}`, { method: "DELETE" }); await refresh(); setNotice("Room deleted successfully."); }
    catch (e) { setError(getErrorMessage(e, "Unable to delete the room.")); }
    finally { setBusy(false); }
  }
  const counts = { total: rooms.length, published: rooms.filter(r => r.status === "PUBLISHED").length, draft: rooms.filter(r => r.status === "DRAFT").length, archived: rooms.filter(r => r.status === "ARCHIVED").length };

  return <div className="space-y-5 text-[#24262a]">
    <header className="admin-card overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-4 p-5 sm:p-6">
        <div><p className="text-xs font-semibold text-orange-800">Website / Home Design{view === "form" && <> / {form.id ? "Edit room" : "Create room"}</>}</p><h1 className="admin-page-title mt-1">{view === "list" ? "Home Design Rooms" : form.id ? "Edit room" : "Create room"}</h1><p className="admin-page-description">{view === "list" ? "Manage room scenes and furniture for your home design experience." : "Set up the interior, room details, and editable furniture."}</p></div>
        {view === "list" ? <div className="flex flex-wrap gap-2"><button type="button" className={secondary} disabled={loading || busy} onClick={() => void refresh()}><RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh</button>{canCreate && <button type="button" className={primary} onClick={openCreate}><Plus size={17} /> Add room</button>}</div> : <button type="button" className={secondary} onClick={leaveForm} disabled={busy || !!uploading}><ArrowLeft size={16} /> Back to rooms</button>}
      </div>
      {view === "list" && <div className="grid grid-cols-2 border-t border-[#eef0f2] md:grid-cols-4">{([["Total rooms", counts.total, LayoutGrid], ["Published", counts.published, CheckCircle2], ["Draft", counts.draft, Pencil], ["Archived", counts.archived, Archive]] as const).map(([name, value, Icon]) => <div key={name} className="flex items-center gap-3 border-b border-r border-[#eef0f2] px-5 py-4 last:border-r-0 md:border-b-0"><span className="grid size-10 place-items-center rounded-lg bg-[#fff3ed] text-[#ed642f]"><Icon size={18}/></span><span><span className="block text-xs text-[#81858a]">{name}</span><span className="mt-0.5 block text-xl font-bold">{value}</span></span></div>)}</div>}
    </header>
    {error && <div role="alert" className="flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"><span>{error}</span><button onClick={() => setError("")} aria-label="Dismiss error"><X size={16}/></button></div>}
    {notice && <div role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">{notice}</div>}
    {view === "list" ? <section className="admin-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#eef0f2] px-5 py-5 sm:px-6"><div><h2 className="text-base font-bold">All rooms</h2><p className="mt-1 text-xs text-[#898c91]">Browse and manage your room collection.</p></div><span className="rounded-full bg-[#f3f4f5] px-3 py-1 text-xs font-semibold text-[#767a80]">{visible.length} rooms</span></div>
      <div className="flex flex-wrap gap-3 border-b border-[#eef0f2] px-5 py-4 sm:px-6"><label className="relative min-w-[220px] flex-1"><span className="sr-only">Search rooms</span><Search size={16} className="absolute left-3.5 top-3 text-[#9b9ea3]"/><input className={`${field} pl-10`} placeholder="Search by room name or slug" value={search} onChange={e => setSearch(e.target.value)}/></label><select aria-label="Filter by status" className={`${field} !w-auto min-w-[150px]`} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}><option value="ALL">All statuses</option>{Object.entries(statusLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select><select aria-label="Filter by category" className={`${field} !w-auto min-w-[155px]`} value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}><option value="ALL">All categories</option>{Object.entries(categories).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
      {loading ? <p className="p-10 text-center text-sm text-[#888]">Loading rooms…</p> : !visible.length ? <div className="px-5 py-16 text-center"><div className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#fff3ed] text-[#ee6b36]"><LayoutGrid size={24}/></div><h3 className="mt-4 font-bold">{rooms.length ? "No matching rooms" : "No rooms yet"}</h3><p className="mx-auto mt-2 max-w-sm text-sm text-[#85898f]">{rooms.length ? "Try another search or filter." : "Add your first room to start building your home design collection."}</p>{!rooms.length && canCreate && <button className={`${primary} mt-5`} onClick={openCreate}><Plus size={16}/> Add room</button>}</div> : <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-[#fafafa] text-[11px] uppercase tracking-wide text-[#989ba0]"><tr><th className="px-6 py-3 font-semibold">Room</th><th className="px-4 py-3 font-semibold">Category</th><th className="px-4 py-3 font-semibold">Furnishing</th><th className="px-4 py-3 font-semibold">Status</th><th className="px-4 py-3 font-semibold">Items</th><th className="px-4 py-3 font-semibold">Order</th><th className="px-6 py-3 text-right font-semibold">Actions</th></tr></thead><tbody>{visible.map(room => <tr key={room.id} className="border-t border-[#f0f1f2] hover:bg-[#fcfcfc]"><td className="px-6 py-4"><div className="flex items-center gap-3"><div className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-[#f3f2f0] text-[#a3a3a3]">{room.thumbnailUrl ? <img src={mediaImageSrc(room.thumbnailUrl)} alt="" className="size-full object-cover"/> : <Box size={20}/>}</div><div><p className="font-semibold">{room.name}</p><p className="mt-1 text-xs text-[#999da1]">/{room.slug}</p></div></div></td><td className="px-4 py-4 text-[#666a70]">{categories[room.category]}</td><td className="px-4 py-4 text-[#666a70]">{levels[room.furnishingLevel]}</td><td className="px-4 py-4"><StatusBadge status={room.status}/></td><td className="px-4 py-4 text-[#666a70]">{room.items.length}</td><td className="px-4 py-4 text-[#666a70]">{room.sortOrder}</td><td className="px-6 py-4"><div className="flex items-center justify-end gap-1">{canUpdate && <><button type="button" aria-label={`Edit ${room.name}`} title="Edit room" className="rounded-lg p-2 text-[#73777c] hover:bg-orange-50 hover:text-orange-700" onClick={() => openEdit(room)}><Pencil size={16}/></button>{room.status !== "PUBLISHED" ? <button type="button" disabled={busy} title="Publish room" aria-label={`Publish ${room.name}`} onClick={() => void changeStatus(room, "PUBLISHED")} className="rounded-lg p-2 text-[#73777c] hover:bg-green-50 hover:text-green-700 disabled:opacity-50"><Eye size={16}/></button> : <button type="button" disabled={busy} title="Archive room" aria-label={`Archive ${room.name}`} onClick={() => void changeStatus(room, "ARCHIVED")} className="rounded-lg p-2 text-[#73777c] hover:bg-gray-100 disabled:opacity-50"><Archive size={16}/></button>}</>}{canDelete && <button type="button" disabled={busy} title="Delete room" aria-label={`Delete ${room.name}`} onClick={() => void remove(room)} className="rounded-lg p-2 text-[#a3a6aa] hover:bg-red-50 hover:text-red-700 disabled:opacity-50"><Trash2 size={16}/></button>}</div></td></tr>)}</tbody></table></div>}
    </section> : <form onSubmit={e => { e.preventDefault(); void persist(form); }} className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-5">
        <section className="admin-card p-5 sm:p-6"><div className="mb-5"><h2 className="text-base font-bold">Room information</h2><p className="mt-1 text-xs text-[#8c9096]">Add the details customers will see when browsing rooms.</p></div><div className="grid gap-4 sm:grid-cols-2"><label><span className={label}>Room name <span className="text-[#ed642f]">*</span></span><input required maxLength={160} className={field} placeholder="e.g. Modern living room" value={form.name} onChange={e => { const name = e.target.value; setForm(f => ({ ...f, name, slug: slugEdited ? f.slug : slugify(name) })); }}/></label><label><span className={label}>URL slug <span className="text-[#ed642f]">*</span></span><input required maxLength={120} className={field} placeholder="modern-living-room" value={form.slug} onChange={e => { setSlugEdited(true); change("slug", e.target.value); }}/></label><label><span className={label}>Room category</span><select className={field} value={form.category} onChange={e => change("category", e.target.value as Category)}>{Object.entries(categories).map(([v,l]) => <option key={v} value={v}>{l}</option>)}</select></label><label><span className={label}>Furnishing type</span><select className={field} value={form.furnishingLevel} onChange={e => change("furnishingLevel", e.target.value as Level)}>{Object.entries(levels).map(([v,l]) => <option key={v} value={v}>{l}</option>)}</select></label><label className="sm:col-span-2"><span className={label}>Description <span className="font-normal text-[#a0a3a7]">(optional)</span></span><textarea className={`${field} min-h-[95px] resize-y`} maxLength={5000} placeholder="Describe this room..." value={form.description ?? ""} onChange={e => change("description", e.target.value || null)}/></label></div></section>
        <section className="admin-card p-5 sm:p-6"><div className="mb-5 flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-lg bg-orange-50 text-[#ed642f]"><FileBox size={20}/></span><div><h2 className="text-base font-bold">Room interior</h2><p className="mt-1 text-xs leading-5 text-[#8c9096]">Upload the fixed room and interior as a single GLB model. Editable furniture is added separately.</p></div></div><label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#d9dadd] bg-[#fafafa] px-4 py-7 text-center hover:border-[#f15a22]"><UploadCloud size={25} className="text-[#ed642f]"/><span className="mt-2 text-sm font-semibold">{uploading === "model" ? "Uploading model…" : form.interiorModelUrl ? "Replace interior model" : "Click to upload a room model"}</span><span className="mt-1 text-xs text-[#a1a4a8]">GLB file, maximum 20 MB</span><input type="file" accept=".glb" disabled={!!uploading || !canCreate} className="sr-only" onChange={e => { void upload("model", e.target.files?.[0]); e.currentTarget.value = ""; }}/></label>{form.interiorModelUrl && <div className="mt-3 flex items-center gap-2 rounded-lg bg-[#f7f8f8] px-3 py-2 text-xs text-[#62676b]"><FileBox size={15} className="shrink-0 text-orange-600"/><span className="min-w-0 flex-1 truncate">{form.interiorModelUrl}</span><button type="button" onClick={() => change("interiorModelUrl", null)} aria-label="Remove interior model"><X size={15}/></button></div>}<label className="mt-4 block"><span className={label}>Or enter model URL</span><input className={field} placeholder="/media/models/… or https://…" value={form.interiorModelUrl ?? ""} onChange={e => change("interiorModelUrl", e.target.value || null)}/></label></section>
        <section className="admin-card p-5 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-base font-bold">Editable furniture</h2><p className="mt-1 text-xs leading-5 text-[#8c9096]">Add published 3D products and set their starting position in the room.</p></div><button type="button" className={secondary} disabled={form.furnishingLevel === "EMPTY" || form.items.length >= 50} onClick={() => change("items", [...form.items, { productVariantId: "", positionX: 0, positionY: 0, positionZ: 0, rotationY: 0 }])}><Plus size={15}/> Add furniture</button></div>{assetError && <p className="mt-3 text-sm text-red-700">{assetError} <button type="button" className="underline" onClick={() => void loadAssets()}>Retry</button></p>}{!form.items.length ? <div className="mt-5 rounded-xl border border-dashed border-[#e4e5e7] bg-[#fafafa] px-4 py-8 text-center"><Box size={22} className="mx-auto text-[#babdc0]"/><p className="mt-2 text-sm font-semibold">No furniture added</p><p className="mt-1 text-xs text-[#999da1]">{form.furnishingLevel === "EMPTY" ? "Empty rooms do not contain preset furniture." : "Furniture placed here can be edited by customers."}</p></div> : <div className="mt-5 space-y-3">{form.items.map((item, index) => <div key={index} className="rounded-xl border border-[#e9eaec] p-4"><div className="flex items-center justify-between"><span className="text-xs font-bold uppercase tracking-wide text-[#999da1]">Item {index + 1}</span><button type="button" aria-label={`Remove furniture ${index + 1}`} className="rounded p-1 text-[#a4a7aa] hover:text-red-600" onClick={() => change("items", form.items.filter((_, n) => n !== index))}><Trash2 size={16}/></button></div><label className="mt-3 block"><span className={label}>Product variant</span><select required className={field} value={item.productVariantId} onChange={e => change("items", form.items.map((i,n) => n === index ? { ...i, productVariantId: e.target.value } : i))}><option value="">Choose a product</option>{item.productVariantId && !assets.some(a => a.variantId === item.productVariantId) && <option value={item.productVariantId}>Unavailable product ({item.productVariantId})</option>}{assets.map(a => <option key={a.variantId} value={a.variantId}>{a.name} · {a.variantName}</option>)}</select></label><div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">{([["positionX","X (m)"],["positionY","Y (m)"],["positionZ","Z (m)"],["rotationY","Rotation (rad)"]] as const).map(([key, title]) => <label key={key}><span className={label}>{title}</span><input type="number" step="0.1" required className={field} value={item[key]} onChange={e => change("items", form.items.map((i,n) => n === index ? { ...i, [key]: e.target.value === "" ? NaN : Number(e.target.value) } : i))}/></label>)}</div></div>)}</div>}</section>
      </div>
      <aside className="space-y-5">
        <section className="admin-card p-5"><h2 className="text-base font-bold">Publishing</h2><p className="mt-1 text-xs leading-5 text-[#8c9096]">Control when this room appears on the website.</p><label className="mt-4 block"><span className={label}>Status</span><select className={field} value={form.status} onChange={e => change("status", e.target.value as Status)}>{Object.entries(statusLabels).map(([v,l]) => <option key={v} value={v}>{l}</option>)}</select></label><label className="mt-4 block"><span className={label}>Display order</span><input type="number" min="0" max="999999" step="1" required className={field} value={form.sortOrder} onChange={e => change("sortOrder", e.target.value === "" ? NaN : Number(e.target.value))}/></label><div className="mt-5 flex gap-2"><button type="button" className={`${secondary} flex-1`} onClick={leaveForm} disabled={busy || !!uploading}>Cancel</button><button type="submit" className={`${primary} flex-1`} disabled={busy || !!uploading || (form.id ? !canUpdate : !canCreate)}>{busy ? "Saving…" : form.id ? "Save changes" : "Create room"}</button></div></section>
        <section className="admin-card p-5"><h2 className="text-base font-bold">Thumbnail</h2><p className="mt-1 text-xs leading-5 text-[#8c9096]">Add a cover image to identify this room in the admin panel.</p><label className="relative mt-4 flex min-h-[155px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed border-[#d9dadd] bg-[#fafafa] text-center hover:border-[#f15a22]">{form.thumbnailUrl ? <img src={mediaImageSrc(form.thumbnailUrl)} alt="Room thumbnail" className="absolute inset-0 size-full object-cover"/> : <><ImagePlus size={24} className="text-[#ed642f]"/><span className="mt-2 text-sm font-semibold">{uploading === "image" ? "Uploading…" : "Upload thumbnail"}</span><span className="mt-1 text-xs text-[#a1a4a8]">JPG, PNG or WebP</span></>}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={!!uploading || !canCreate} className="sr-only" onChange={e => { void upload("image", e.target.files?.[0]); e.currentTarget.value = ""; }}/></label>{form.thumbnailUrl && <div className="mt-2 flex justify-between text-xs"><span className="text-[#888]">Click image to replace</span><button type="button" className="text-red-600" onClick={() => change("thumbnailUrl", null)}>Remove</button></div>}<label className="mt-4 block"><span className={label}>Or enter image URL</span><input className={field} placeholder="https://…" value={form.thumbnailUrl ?? ""} onChange={e => change("thumbnailUrl", e.target.value || null)}/></label></section>
        <section className="admin-card p-5"><h2 className="text-base font-bold">Room dimensions</h2><p className="mt-1 text-xs leading-5 text-[#8c9096]">Set the size of the room in metres.</p><div className="mt-4 grid grid-cols-3 gap-2">{([["widthM","Width",1,8],["lengthM","Length",1,8],["heightM","Height",2,4]] as const).map(([key, title, min, max]) => <label key={key}><span className={label}>{title}</span><input type="number" min={min} max={max} step="0.1" required className={field} value={form[key]} onChange={e => change(key, e.target.value === "" ? NaN : Number(e.target.value))}/></label>)}</div><div className="mt-4 flex gap-2 rounded-lg bg-[#fff8f3] p-3 text-xs leading-5 text-[#9b765f]"><CircleHelp size={15} className="mt-0.5 shrink-0"/>Match these dimensions to your uploaded room model.</div></section>
      </aside>
    </form>}
  </div>;
}
