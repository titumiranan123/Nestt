"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, Box, Layers3, SlidersHorizontal, Tag } from "lucide-react";
import CatalogFilters from "@/components/admin/catalog/CatalogFilters";
import CatalogFormDrawer from "@/components/admin/catalog/CatalogFormDrawer";
import { CatalogHeader } from "@/components/admin/catalog/CatalogHeader";
import CatalogPagination from "@/components/admin/catalog/CatalogPagination";
import CatalogStatsGrid, { type CatalogStat } from "@/components/admin/catalog/CatalogStatsGrid";
import CatalogTable from "@/components/admin/catalog/CatalogTable";
import AttributeCatalogManager from "@/components/admin/catalog/AttributeCatalogManager";
import CategoryCatalogManager from "@/components/admin/catalog/CategoryCatalogManager";
import { confirmAdminAction, showAdminNotice } from "@/lib/admin-swal";
import { demoAttributes, demoBrands, demoCategories, demoProducts, type CatalogRecord } from "@/lib/catalog-demo-data";
import { brandApi, type BrandInput } from "@/lib/api/admin-tools";
import { useCatalogPermissions } from "@/features/catalog-groups/hooks";
import { getErrorMessage } from "@/lib/api/errors";

type CatalogKind = "products" | "categories" | "attributes" | "brands";
type CatalogForm = CatalogRecord;

const datasets: Record<CatalogKind, CatalogRecord[]> = {
  products: demoProducts,
  categories: demoCategories,
  attributes: demoAttributes,
  brands: demoBrands,
};

const config: Record<CatalogKind, { title: string; singular: string; eyebrow: string; description: string; icon: CatalogStat["icon"] }> = {
  products: { title: "All Products", singular: "Product", eyebrow: "Catalog workspace", description: "Manage your product catalog, stock levels, visibility, and storefront details.", icon: Box },
  categories: { title: "Category List", singular: "Category", eyebrow: "Category", description: "Organize storefront navigation, publish status, and category media from one clean workspace.", icon: Layers3 },
  attributes: { title: "Attributes", singular: "Attribute", eyebrow: "Attributes", description: "Create reusable color, size, material, and option sets for product variants.", icon: SlidersHorizontal },
  brands: { title: "Brands", singular: "Brand", eyebrow: "Brands", description: "Manage brand identity, visibility, and storefront logo presentation.", icon: BadgeCheck },
};

const emptyForm = (): CatalogForm => ({ id: "", name: "", slug: "", isPublished: true, description: "", options: [], productCount: 0, price: 0, stock: 0 });
const makeSlug = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export default function CatalogManager({ kind }: { kind: CatalogKind }) {
  if (kind === "categories") return <CategoryCatalogManager />;
  if (kind === "attributes") return <AttributeCatalogManager />;
  return <DemoCatalogManager kind={kind} />;
}

function DemoCatalogManager({ kind }: { kind: Exclude<CatalogKind, "categories"> }) {
  const queryClient = useQueryClient();
  const permissions = useCatalogPermissions();
  const reorder = useMutation({ mutationFn: ({ id, targetId, position }: { id: string; targetId: string; position: "before" | "after" }) => brandApi.reorder(id, targetId, position), onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "brands"] }) });
  const brandQuery = useQuery({ queryKey: ["admin", "brands"], queryFn: ({ signal }) => brandApi.list(signal), enabled: kind === "brands" });
  const [localRows, setLocalRows] = useState<CatalogRecord[]>(() => datasets[kind].map((row) => ({ ...row, options: row.options ? [...row.options] : [] })));
  const rows = kind === "brands" ? brandQuery.data ?? [] : localRows;
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All status");
  const [category, setCategory] = useState("All categories");
  const [brand, setBrand] = useState("All brands");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [uploadPending, setUploadPending] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isLoadingEdit, setIsLoadingEdit] = useState(false);
  const [loadError, setLoadError] = useState("");
  const editRequest = useRef(0);
  const [editing, setEditing] = useState<CatalogRecord | null>(null);
  const [form, setForm] = useState<CatalogForm>(emptyForm);
  const [optionText, setOptionText] = useState("");
  const pageSize = kind === "products" ? 8 : 10;
  const meta = config[kind];

  const filtered = useMemo(() => rows.filter((row) => {
    const query = search.trim().toLowerCase();
    const matchesQuery = !query || [row.name, row.slug, row.id, row.sku, row.category, row.brand].some((value) => value?.toLowerCase().includes(query));
    const matchesStatus = status === "All status" || (status === "Published" ? row.isPublished : !row.isPublished);
    const matchesCategory = kind !== "products" || category === "All categories" || row.category === category;
    const matchesBrand = kind !== "products" || brand === "All brands" || row.brand === brand;
    return matchesQuery && matchesStatus && matchesCategory && matchesBrand;
  }), [rows, search, status, category, brand, kind]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);
  const stats: CatalogStat[] = [
    { label: `Total ${kind}`, value: rows.length, icon: meta.icon, note: "In this demo workspace" },
    { label: "Published", value: rows.filter((row) => row.isPublished).length, icon: Tag, note: "Visible on storefront" },
    { label: "Draft", value: rows.filter((row) => !row.isPublished).length, icon: Box, note: "Not publicly visible" },
    { label: "Products linked", value: rows.reduce((sum, row) => sum + (row.productCount ?? 0), 0), icon: Layers3, note: "Across this collection" },
  ];

  const setField = (key: keyof CatalogRecord, value: string | boolean | number) => setForm((current) => ({ ...current, [key]: value }));
  const openCreate = () => { editRequest.current++; setIsLoadingEdit(false); setLoadError(""); setEditing(null); setForm(emptyForm()); setOptionText(""); setDrawerOpen(true); };
  const openEdit = async (row: CatalogRecord) => {
    const requestId = ++editRequest.current;
    setEditing(row);
    setDrawerOpen(true);
    setLoadError("");
    if (kind !== "brands") { setForm({ ...row }); setOptionText(row.options?.join(", ") ?? ""); return; }
    setIsLoadingEdit(true);
    try {
      const brands = await queryClient.fetchQuery({ queryKey: ["admin", "brands"], queryFn: ({ signal }) => brandApi.list(signal), staleTime: 0 });
      const current = brands.find((brand) => brand.id === row.id);
      if (!current) throw new Error("This brand is no longer available.");
      if (requestId !== editRequest.current) return;
      setEditing(current);
      setForm({ ...current });
      setOptionText(current.options?.join(", ") ?? "");
    } catch (error) {
      if (requestId === editRequest.current) setLoadError(getErrorMessage(error, "Could not load this brand."));
    } finally {
      if (requestId === editRequest.current) setIsLoadingEdit(false);
    }
  };
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (uploadPending || saving) return;
    if (editing && editing.isPublished !== form.isPublished && !await confirmVisibility(editing, form.isPublished)) return;
    const record = { ...form, name: form.name.trim(), slug: form.slug.trim() || makeSlug(form.name), createdAt: editing?.createdAt ?? new Date().toISOString(), options: kind === "attributes" ? optionText.split(",").map((value) => value.trim()).filter(Boolean) : form.options };
    if (kind === "brands") {
      const input: BrandInput = { name: record.name, slug: record.slug, description: record.description || null, logo: record.logo || null, verified: Boolean(record.verified), isPublished: record.isPublished, metaTitle: record.metaTitle || null, metaDescription: record.metaDescription || null, metaKeywords: record.metaKeywords ?? "" };
      try {
        setSaving(true);
        if (editing) await brandApi.update(editing.id, input); else await brandApi.create(input);
        await queryClient.invalidateQueries({ queryKey: ["admin", "brands"] });
      } catch (error) { void showAdminNotice("Brand could not be saved", getErrorMessage(error), "error"); return; }
      finally { setSaving(false); }
    } else if (editing) setLocalRows((current) => current.map((row) => row.id === editing.id ? { ...row, ...record, id: row.id } : row));
    else {
      const prefix = kind === "products" ? "PR" : kind === "attributes" ? "ATR" : "BR";
      const next = String(Math.max(0, ...rows.map((row) => Number(row.id.match(/(\d+)$/)?.[1] ?? 0))) + 1).padStart(3, "0");
      setLocalRows((current) => [{ ...record, id: `${prefix}-${next}` }, ...current]);
    }
    setDrawerOpen(false);
    if (kind !== "brands") void showAdminNotice(`${meta.singular} ${editing ? "updated" : "created"}`, "The change is saved in temporary demo data for this session.", "success");
  };
  const remove = async (row: CatalogRecord) => {
    if (!await confirmAdminAction(`Delete ${row.name}?`, kind === "brands" ? "This brand will be removed from the catalog." : "This only removes the item from the temporary demo list.")) return;
    if (kind === "brands") {
      try { await brandApi.remove(row.id); await queryClient.invalidateQueries({ queryKey: ["admin", "brands"] }); }
      catch (error) { void showAdminNotice("Brand could not be deleted", getErrorMessage(error), "error"); return; }
    } else setLocalRows((current) => current.filter((item) => item.id !== row.id));
    setSelected((current) => current.filter((id) => id !== row.id));
  };
  const confirmVisibility = (row: CatalogRecord, isPublished: boolean) => confirmAdminAction(`${isPublished ? "Publish" : "Unpublish"} ${row.name}?`, kind === "brands" ? "This updates the brand storefront visibility." : "This changes the publishing status in the current demo session.");
  const togglePublished = async (row: CatalogRecord) => {
    const isPublished = !row.isPublished;
    if (!await confirmVisibility(row, isPublished)) return;
    if (kind === "brands") {
      const input: BrandInput = { name: row.name, slug: row.slug, description: row.description || null, logo: row.logo || null, verified: Boolean(row.verified), isPublished, metaTitle: row.metaTitle || null, metaDescription: row.metaDescription || null, metaKeywords: row.metaKeywords ?? "" };
      try { await brandApi.update(row.id, input); await queryClient.invalidateQueries({ queryKey: ["admin", "brands"] }); }
      catch (error) { void showAdminNotice("Brand could not be updated", getErrorMessage(error), "error"); }
    } else setLocalRows((current) => current.map((item) => item.id === row.id ? { ...item, isPublished } : item));
  };
  const toggleSelected = (id: string) => setSelected((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  const toggleAll = () => setSelected((current) => visible.length && visible.every((row) => current.includes(row.id) ) ? current.filter((id) => !visible.some((row) => row.id === id)) : [...new Set([...current, ...visible.map((row) => row.id)])]);
  const reset = () => { setSearch(""); setStatus("All status"); setCategory("All categories"); setBrand("All brands"); setPage(1); };
  const exportRows = () => {
    const csv = ["id,name,slug,status", ...filtered.map((row) => [row.id, row.name, row.slug, row.isPublished ? "Published" : "Draft"].map((value) => `"${String(value).replaceAll('"', '""')}"`).join(","))].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = `${kind}.csv`; anchor.click(); URL.revokeObjectURL(url);
  };

  return <div className={`animate-fade-up space-y-5 ${kind === "brands" ? "brand-page" : ""}`}>
    {kind === "brands" && reorder.isError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{getErrorMessage(reorder.error, "Could not update brand order.")}</p>}
    {kind === "brands" && brandQuery.isError && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{getErrorMessage(brandQuery.error)} <button onClick={() => void brandQuery.refetch()} className="ml-2 font-semibold underline">Retry</button></div>}
    <CatalogHeader eyebrow={meta.eyebrow} title={meta.title} description={meta.description} singular={meta.singular} canCreate={kind !== "products"} onCreate={openCreate} onExport={exportRows} plain={kind === "brands"}/>
    {kind === "products" && <CatalogStatsGrid stats={stats}/>}
    <section className="rounded-2xl border border-brand/10 bg-white p-3 sm:p-4">
      <CatalogFilters kind={kind} rows={rows} search={search} status={status} category={category} brand={brand} onSearch={(value) => { setSearch(value); setPage(1); }} onStatus={(value) => { setStatus(value); setPage(1); }} onCategory={(value) => { setCategory(value); setPage(1); }} onBrand={(value) => { setBrand(value); setPage(1); }} onReset={reset}/>
    </section>
    <section className="overflow-hidden rounded-2xl border border-brand/10 bg-white">
      <CatalogTable kind={kind} canReorder={kind === "brands" && permissions.update && !reorder.isPending} onReorder={(row, target, position) => reorder.mutate({ id: row.id, targetId: target.id, position })} rows={visible} selected={selected} onToggleSelected={toggleSelected} onToggleAll={toggleAll} onTogglePublished={togglePublished} onEdit={openEdit} onDelete={remove}/>
      <CatalogPagination total={filtered.length} page={page} pageSize={pageSize} pageCount={pageCount} onPageChange={setPage}/>
    </section>
    {kind !== "products" && <CatalogFormDrawer kind={kind} singular={meta.singular} open={drawerOpen} editing={editing} rows={rows} form={form} optionText={optionText} onOptionText={setOptionText} onChange={setField} onClose={() => { if (!uploadPending && !saving) { editRequest.current++; setDrawerOpen(false); } }} onSubmit={save} onUploadPending={setUploadPending} isSaving={uploadPending || saving} isLoading={isLoadingEdit} loadError={loadError} onRetry={() => { if (editing) void openEdit(editing); }}/> }
  </div>;
}
