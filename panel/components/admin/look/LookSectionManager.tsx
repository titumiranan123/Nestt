"use client";
import { useEffect, useState, type FormEvent, type MouseEvent } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { OrderDialog, OrderDialogFooter } from "@/components/admin/orders/OrderDialog";
import { uploadCatalogImage } from "@/components/admin/shared/ImageUploader";
import { mediaImageSrc } from "@/features/media/api";
import { apiClient } from "@/lib/api/client";
import { getErrorMessage } from "@/lib/api/errors";
import { usePermission } from "@/hooks/use-permission";

type Point = { x: number; y: number; productId: string | null; variantId: string | null };
type Look = { title: string; imageUrl: string; imageAlt: string; imageWidth: number; imageHeight: number; hotspots: Point[] };
type Section = { title: string; description: string; isPublished: boolean; looks: Look[] };
type Product = { id: string; name: string; variants: { id: string; name: string }[] };
const empty = (): Section => ({ title: "Get the look", description: "Ideas to inspire every room in your home.", isPublished: false, looks: [] });
const input = "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-2 focus:outline-orange-400";
const action = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#f15a22] px-4 text-sm font-semibold text-white disabled:opacity-50";

export function LookSectionManager() {
  const canCreate = usePermission("website:create"), canUpdate = usePermission("website:update");
  const [saved, setSaved] = useState<Section | null>(null), [form, setForm] = useState<Section>(empty);
  const [products, setProducts] = useState<Product[]>([]), [open, setOpen] = useState(false), [loading, setLoading] = useState(true), [busy, setBusy] = useState(false), [uploading, setUploading] = useState(false), [error, setError] = useState(""), [notice, setNotice] = useState("");
  useEffect(() => { let active = true; Promise.all([apiClient<{ section: Section | null }>("/admin/look-section"), apiClient<Product[]>("/admin/look-section/options")]).then(([value, options]) => { if (active) { setSaved(value.section); setProducts(options); } }).catch(e => { if (active) setError(getErrorMessage(e, "Could not load section.")); }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, []);
  function edit() { setForm(saved ? { title: saved.title, description: saved.description ?? "", isPublished: saved.isPublished, looks: saved.looks.map(l => ({ title: l.title, imageUrl: l.imageUrl, imageAlt: l.imageAlt, imageWidth: l.imageWidth, imageHeight: l.imageHeight, hotspots: l.hotspots.map(h => ({ x: Number(h.x), y: Number(h.y), productId: h.productId, variantId: h.variantId })) })) } : empty()); setError(""); setNotice(""); setOpen(true); }
  function changeLook(index: number, change: Partial<Look>) { setForm(f => ({ ...f, looks: f.looks.map((l, i) => i === index ? { ...l, ...change } : l) })); }
  async function upload(file?: File) {
    if (!file) return;
    setUploading(true); setError("");
    try {
      const image = await createImageBitmap(file, { imageOrientation: "from-image" });
      const width = image.width, height = image.height; image.close();
      const path = await uploadCatalogImage(file, crypto.randomUUID(), 0, true);
      setForm(f => ({ ...f, looks: [...f.looks, { title: "", imageAlt: "", imageUrl: path, imageWidth: width, imageHeight: height, hotspots: [] }] }));
    } catch (e) { setError(getErrorMessage(e, "Could not upload image.")); } finally { setUploading(false); }
  }
  function addPoint(event: MouseEvent<HTMLDivElement>, index: number) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    setForm(f => ({ ...f, looks: f.looks.map((l, i) => i === index ? { ...l, hotspots: [...l.hotspots, { x, y, productId: null, variantId: null }] } : l) }));
  }
  async function save(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try { const result = await apiClient<Section>("/admin/look-section", { method: saved ? "PUT" : "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(form) }); setSaved(result); setOpen(false); setNotice("Section saved."); }
    catch (e) { setError(getErrorMessage(e, "Could not save section.")); } finally { setBusy(false); }
  }
  return <div className="space-y-5">
    <header className="admin-card flex flex-wrap items-start justify-between gap-4 p-6"><div><p className="text-xs font-semibold text-orange-800">Website / Get the Look</p><h1 className="admin-page-title mt-1">Get the Look</h1><p className="admin-page-description">Manage the homepage header, room images and shoppable points.</p></div>{!loading && (saved ? canUpdate : canCreate) && <button className={action} onClick={edit}>{saved ? <Pencil size={16}/> : <Plus size={16}/>} {saved ? "Edit section" : "Create section"}</button>}</header>
    {error && !open && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}{notice && <p role="status" className="text-sm text-green-700">{notice}</p>}
    {loading ? <p className="admin-card p-6">Loading…</p> : saved ? <section className="admin-card p-5"><div className="flex items-start justify-between gap-3"><div><h2 className="text-xl font-semibold">{saved.title}</h2><p className="mt-1 text-sm text-gray-500">{saved.description}</p><p className="mt-2 text-xs text-gray-500">{saved.isPublished ? "Published" : "Draft"} · {saved.looks.length} images</p></div>{canUpdate && <button onClick={edit} aria-label="Edit section" className="rounded-lg border p-2"><Pencil size={17}/></button>}</div><div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">{saved.looks.map((l,i) => <div key={i} className="relative overflow-hidden rounded-lg bg-gray-100"><img src={mediaImageSrc(l.imageUrl)} alt={l.imageAlt} className="aspect-square w-full object-cover"/><span className="absolute inset-x-0 bottom-0 bg-black/60 p-2 text-sm text-white">{l.title} · {l.hotspots.length} points</span></div>)}</div></section> : <section className="admin-card p-10 text-center"><h2 className="font-semibold">No section yet</h2><p className="mt-2 text-sm text-gray-500">Create the section and add images with product points.</p></section>}
    <OrderDialog open={open} onClose={() => { if (!busy && !uploading) setOpen(false); }} title={saved ? "Edit Get the Look" : "Create Get the Look"} description="Click on each image to place a point, then choose its product or variant." width="max-w-3xl">
      <form onSubmit={save} className="space-y-6 p-5 sm:p-6"><label className="block text-sm font-medium">Header<input className={`${input} mt-1`} required maxLength={160} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}/></label><label className="block text-sm font-medium">Description<input className={`${input} mt-1`} maxLength={500} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}/></label><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isPublished} onChange={e => setForm({ ...form, isPublished: e.target.checked })}/> Publish on website</label>
      <div className="flex items-center justify-between gap-3"><h3 className="font-semibold">Room images</h3><label className={`${action} cursor-pointer`}>{uploading ? "Uploading…" : "Add image"}<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={uploading} className="sr-only" onChange={e => { void upload(e.target.files?.[0]); e.target.value = ""; }}/></label></div>
      {form.looks.map((look, index) => <article key={index} className="space-y-4 rounded-xl border p-4"><div className="flex items-center justify-between"><h4 className="font-semibold">Image {index + 1}</h4><button type="button" onClick={() => setForm(f => ({ ...f, looks: f.looks.filter((_, i) => i !== index) }))} className="text-sm text-red-700">Remove image</button></div><div className="grid gap-3 sm:grid-cols-2"><label className="text-sm">Image title<input required className={`${input} mt-1`} value={look.title} onChange={e => changeLook(index,{title:e.target.value})}/></label><label className="text-sm">Image description<input required className={`${input} mt-1`} value={look.imageAlt} onChange={e => changeLook(index,{imageAlt:e.target.value})}/></label></div><p className="text-sm text-gray-500">Click the furniture to add a point. Use the coordinate fields below to adjust it.</p><div className="relative w-full cursor-crosshair overflow-hidden bg-gray-100" style={{ aspectRatio: `${look.imageWidth} / ${look.imageHeight}` }} onClick={e => addPoint(e,index)}><img src={mediaImageSrc(look.imageUrl)} alt={look.imageAlt} className="absolute inset-0 h-full w-full object-contain"/>{look.hotspots.map((point,pi)=><span key={pi} className="absolute grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white bg-[#f15a22] text-xs font-bold text-white shadow" style={{left:`${point.x*100}%`,top:`${point.y*100}%`}}>{pi+1}</span>)}</div>
      {look.hotspots.map((point,pi) => <div key={pi} className="grid gap-2 rounded-lg bg-gray-50 p-3 sm:grid-cols-[1fr_80px_80px_auto]"><label className="text-xs">Point {pi+1}: product or variant<select required className={`${input} mt-1`} value={point.variantId ? `v:${point.variantId}` : point.productId ? `p:${point.productId}` : ""} onChange={e => { const [kind,id]=e.target.value.split(":"); changeLook(index,{hotspots:look.hotspots.map((h,n)=>n===pi?{...h,productId:kind==="p"?id:null,variantId:kind==="v"?id:null}:h)}); }}><option value="">Select product or variant</option>{products.map(product=><optgroup key={product.id} label={product.name}><option value={`p:${product.id}`}>{product.name} (default)</option>{product.variants.map(v=><option key={v.id} value={`v:${v.id}`}>{v.name}</option>)}</optgroup>)}</select></label>{(["x","y"] as const).map(axis=><label key={axis} className="text-xs">{axis.toUpperCase()} %<input type="number" min="0" max="100" step="0.01" required className={`${input} mt-1`} value={Math.round(point[axis]*10000)/100} onChange={e => changeLook(index,{hotspots:look.hotspots.map((h,n)=>n===pi?{...h,[axis]:Number(e.target.value)/100}:h)})}/></label>)}<button type="button" aria-label={`Remove point ${pi+1}`} onClick={()=>changeLook(index,{hotspots:look.hotspots.filter((_,n)=>n!==pi)})} className="self-end p-2 text-red-700"><Trash2 size={18}/></button></div>)}
      </article>)}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}<OrderDialogFooter><button type="button" onClick={()=>setOpen(false)} disabled={busy || uploading} className="rounded-lg border px-4 py-2 text-sm">Cancel</button><button type="submit" disabled={busy || uploading} className={action}>{busy ? "Saving…" : "Save section"}</button></OrderDialogFooter></form>
    </OrderDialog>
  </div>;
}
