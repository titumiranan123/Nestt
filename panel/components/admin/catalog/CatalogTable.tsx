"use client";

import { useMemo, useState } from "react";
import { BadgeCheck, GripVertical, Box, ChevronDown, ChevronRight, Edit3, Layers3, SlidersHorizontal, Trash2 } from "lucide-react";
import { DragDropContext, Draggable, Droppable, type DropResult } from "@hello-pangea/dnd";
import { EmptyRow } from "@/components/admin/catalog/EmptyRow";
import { PublishSwitch } from "@/components/admin/catalog/PublishSwitch";
import { StatusPill } from "@/components/admin/catalog/StatusPill";
import type { CatalogRecord } from "@/lib/catalog-demo-data";
import { catalogImageSrc } from "@/features/catalog-groups/api";

type CatalogKind = "products" | "categories" | "attributes" | "brands";
type CatalogTableProps = {
  kind: CatalogKind;
  rows: CatalogRecord[];
  selected: string[];
  onToggleSelected: (id: string) => void;
  onToggleAll: () => void;
  onTogglePublished: (row: CatalogRecord) => void;
  onEdit: (row: CatalogRecord) => void;
  onDelete: (row: CatalogRecord) => void;
  onReorder?: (row: CatalogRecord, target: CatalogRecord, position: "before" | "after") => void;
  canReorder?: boolean;
};

const money = (value = 0) => `Tk. ${value.toLocaleString("en-BD")}`;
const dateLabel = (value?: string) => value ? new Date(value).toLocaleDateString("en-GB") : "—";
const timeLabel = (value?: string) => value ? new Date(value).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : "—";

export default function CatalogTable(props: CatalogTableProps) {
  const { kind } = props;
  if (kind === "categories") return <CategoryTable {...props} />;
  if (kind === "brands") return <BrandTable {...props} />;
  if (kind === "attributes") return <AttributeTable {...props} />;
  return <ProductTable {...props} />;
}

function CategoryTable({ rows, onTogglePublished, onEdit, onDelete, onReorder, canReorder }: CatalogTableProps) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const childrenByParent = useMemo(() => {
    const grouped = new Map<string, CatalogRecord[]>();
    const ids = new Set(rows.map((row) => row.id));
    rows.forEach((row) => {
      if (!row.parentId || !ids.has(row.parentId)) return;
      grouped.set(row.parentId, [...(grouped.get(row.parentId) ?? []), row]);
    });
    return grouped;
  }, [rows]);
  const ids = new Set(rows.map((row) => row.id));
  const roots = rows.filter((row) => !row.parentId || !ids.has(row.parentId));
  const visibleRows: { category: CatalogRecord; number: string; depth: number }[] = [];
  const append = (category: CatalogRecord, number: string, depth = 0) => {
    visibleRows.push({ category, number, depth });
    if (expanded[category.id]) (childrenByParent.get(category.id) ?? []).forEach((child, index) => append(child, `${number}.${index + 1}`, depth + 1));
  };
  roots.forEach((row, index) => append(row, String(index + 1)));
  const onDragEnd = (result: DropResult) => {
    if (!result.destination || result.destination.index === result.source.index) return;
    const source = visibleRows[result.source.index]?.category;
    const target = visibleRows[result.destination.index]?.category;
    if (source && target) onReorder?.(source, target, result.destination.index < result.source.index ? "before" : "after");
  };
  const renderRow = ({ category, number, depth }: typeof visibleRows[number], index: number) => {
    const children = childrenByParent.get(category.id) ?? [];
    const isExpanded = expanded[category.id] ?? false;
    return <Draggable key={category.id} draggableId={category.id} index={index} isDragDisabled={!canReorder}>
      {(drag) => <tr ref={drag.innerRef} {...drag.draggableProps} className={`${depth ? "bg-brand-soft/25" : "bg-white"} divide-x divide-gray-100 transition-colors hover:bg-orange-50/50`}>
        <td className="whitespace-nowrap px-4 py-4 text-sm font-medium text-gray-700"><div className="flex items-center gap-1">{canReorder && <span {...drag.dragHandleProps} aria-label={`Move ${category.name}`} className="cursor-grab rounded text-gray-400 hover:text-secondary focus-visible:outline-2 focus-visible:outline-secondary"><GripVertical size={16} /></span>}{number}</div></td>
        <td className="px-4 py-4 text-sm text-gray-700">
          <div className="flex items-center gap-3" style={{ paddingLeft: `${depth * 28}px` }}>
            {children.length ? <button type="button" aria-label={`${isExpanded ? "Collapse" : "Expand"} ${category.name}`} aria-expanded={isExpanded} onClick={() => setExpanded((current) => ({ ...current, [category.id]: !isExpanded }))} className="grid size-8 shrink-0 place-items-center rounded-lg border border-brand/15 text-brand transition hover:bg-brand-soft">{isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}</button> : <span className="w-8 shrink-0 text-center text-gray-300">{depth ? "└" : ""}</span>}
            <span><strong className="block font-semibold text-gray-800">{category.name}</strong></span>
          </div>
        </td>
        <td className="whitespace-nowrap px-4 py-4 text-sm font-semibold text-gray-700">{category.productCount ?? 0}</td>
        <td className="whitespace-nowrap px-4 py-4 text-center">{category.logo ? <img src={catalogImageSrc(category.logo)} alt={`${category.name} logo`} className="mx-auto size-9 rounded-md object-cover" /> : <span className="text-sm text-gray-400">—</span>}</td>
        <td className="whitespace-nowrap px-4 py-4">{category.isPopular ? <span className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-semibold text-accent">Popular</span> : <span className="text-sm text-gray-400">—</span>}</td>
        <td className="whitespace-nowrap px-4 py-4 text-xs text-gray-600"><span className="block">{dateLabel(category.createdAt)}</span><span className="mt-1 block text-gray-400">{timeLabel(category.createdAt)}</span></td>
        <td className="whitespace-nowrap px-4 py-4"><button type="button" role="switch" aria-checked={category.isPublished} aria-label={`Publish ${category.name}`} title={category.isPublished ? "Published" : "Hidden"} onClick={() => onTogglePublished(category)} className={`relative inline-flex h-6 w-11 cursor-pointer items-center rounded-full transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary ${category.isPublished ? "bg-secondary" : "bg-gray-300"}`}><span className={`size-5 rounded-full bg-white shadow-sm transition-transform ${category.isPublished ? "translate-x-[22px]" : "translate-x-0.5"}`} /></button></td>
        <td className="whitespace-nowrap px-4 py-4"><div className="flex items-center gap-1"><button type="button" aria-label={`Edit ${category.name}`} title="Edit" onClick={() => onEdit(category)} className="grid size-8 place-items-center rounded-md text-brand hover:bg-brand-soft"><Edit3 size={16}/></button><button type="button" aria-label={`Delete ${category.name}`} title="Delete" onClick={() => onDelete(category)} className="grid size-8 place-items-center rounded-md text-accent hover:bg-orange-50"><Trash2 size={16}/></button></div></td>
      </tr>}
    </Draggable>;
  };

  return <DragDropContext onDragEnd={onDragEnd}><div className="overflow-x-auto"><table className="w-full min-w-[1080px] table-fixed divide-y divide-gray-100 text-left text-sm">
    <colgroup><col className="w-[7%]" /><col className="w-[26%]" /><col className="w-[10%]" /><col className="w-[9%]" /><col className="w-[9%]" /><col className="w-[13%]" /><col className="w-[11%]" /><col className="w-[15%]" /></colgroup>
    <thead className="border-b border-brand/10 bg-brand-soft/45 text-xs font-semibold uppercase tracking-[0.14em] text-gray-600"><tr className="divide-x divide-gray-100">{["SL", "Category Name", "Products", "Logo", "Popular", "Created On", "Status", "Action"].map((heading) => <th key={heading} className="px-4 py-3.5 text-left">{heading}</th>)}</tr></thead>
    <Droppable droppableId="categories" isDropDisabled={!canReorder}>{(drop) => <tbody ref={drop.innerRef} {...drop.droppableProps} className="divide-y divide-gray-100 bg-white">{visibleRows.map(renderRow)}{drop.placeholder}{!roots.length && <EmptyRow columns={8} kind="categories" />}</tbody>}</Droppable>
  </table></div></DragDropContext>;
}

function BrandTable({ rows, onTogglePublished, onEdit, onDelete, onReorder, canReorder }: CatalogTableProps) {
  const onDragEnd = (result: DropResult) => {
    if (!result.destination || result.destination.index === result.source.index) return;
    const source = rows[result.source.index];
    const target = rows[result.destination.index];
    if (source && target) onReorder?.(source, target, result.destination.index < result.source.index ? "before" : "after");
  };
  return <DragDropContext onDragEnd={onDragEnd}><div className="overflow-x-auto"><table className="w-full min-w-[850px] divide-y divide-gray-100 text-left text-sm">
    <thead className="border-b border-brand/10 bg-brand-soft/45 text-xs font-medium uppercase tracking-[0.08em] text-gray-600"><tr className="divide-x divide-gray-100">{["SL", "Brand Name", "Logo", "Created On", "Publish", "Action"].map((heading) => <th key={heading} className="px-5 py-3.5">{heading}</th>)}</tr></thead>
    <Droppable droppableId="brands" isDropDisabled={!canReorder}>{(drop) => <tbody ref={drop.innerRef} {...drop.droppableProps} className="divide-y divide-gray-100 bg-white">{rows.map((brand, index) => <Draggable key={brand.id} draggableId={brand.id} index={index} isDragDisabled={!canReorder}>{(drag) => <tr ref={drag.innerRef} {...drag.draggableProps} className={`${index % 2 ? "bg-brand-soft/15" : "bg-white"} divide-x divide-gray-100 transition-colors hover:bg-orange-50/50`}>
      <td className="whitespace-nowrap px-5 py-4 font-medium text-gray-700"><div className="flex items-center gap-1">{canReorder && <span {...drag.dragHandleProps} aria-label={`Move ${brand.name}`} className="cursor-grab rounded text-gray-400 hover:text-secondary focus-visible:outline-2 focus-visible:outline-secondary"><GripVertical size={16} /></span>}{index + 1}</div></td>
      <td className="whitespace-nowrap px-5 py-4"><strong className="block text-sm font-medium text-gray-900">{brand.name}</strong></td>
      <td className="px-5 py-4">{brand.logo ? <img src={catalogImageSrc(brand.logo)} alt={`${brand.name} logo`} className="h-9 w-16 rounded-md object-contain" /> : <span className="text-sm text-gray-400">—</span>}</td>
      <td className="whitespace-nowrap px-5 py-4 text-sm font-normal text-gray-600"><span className="block">{dateLabel(brand.createdAt)}</span><span className="mt-1 block text-xs text-gray-500">{timeLabel(brand.createdAt)}</span></td>
      <td className="whitespace-nowrap px-5 py-4"><button type="button" role="switch" aria-checked={brand.isPublished} aria-label={`Publish ${brand.name}`} title={brand.isPublished ? "Published" : "Hidden"} onClick={() => onTogglePublished(brand)} className={`relative inline-flex h-6 w-11 cursor-pointer items-center rounded-full transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary ${brand.isPublished ? "bg-secondary" : "bg-gray-300"}`}><span className={`size-5 rounded-full bg-white shadow-sm transition-transform ${brand.isPublished ? "translate-x-[22px]" : "translate-x-0.5"}`} /></button></td>
      <td className="whitespace-nowrap px-5 py-4"><div className="flex items-center gap-1"><button type="button" aria-label={`Edit ${brand.name}`} title="Edit" onClick={() => onEdit(brand)} className="grid size-8 place-items-center rounded-md text-brand hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-brand"><Edit3 size={16} /></button><button type="button" aria-label={`Delete ${brand.name}`} title="Delete" onClick={() => onDelete(brand)} className="grid size-8 place-items-center rounded-md text-accent hover:bg-orange-50 focus-visible:outline-2 focus-visible:outline-secondary"><Trash2 size={16} /></button></div></td>
    </tr>}</Draggable>)}{drop.placeholder}{rows.length === 0 && <EmptyRow columns={6} kind="brands" />}</tbody>}</Droppable>
  </table></div></DragDropContext>;
}

function AttributeTable({ rows, onTogglePublished, onEdit, onDelete }: CatalogTableProps) {
  return <div className="overflow-x-auto"><table className="w-full min-w-[950px] table-fixed divide-y divide-gray-100 text-left text-sm">
    <colgroup><col className="w-[5%]" /><col className="w-[9.5%]" /><col className="w-[49.5%]" /><col className="w-[9%]" /><col className="w-[9%]" /><col className="w-[8%]" /><col className="w-[10%]" /></colgroup>
    <thead className="border-b border-brand/10 bg-brand-soft/45 text-xs font-semibold uppercase tracking-[0.14em] text-gray-600"><tr className="divide-x divide-gray-100">{["Id", "Attribute", "Option values", "Type", "Filter", "Publish", "Action"].map((heading) => <th key={heading} className="px-2 py-3.5">{heading}</th>)}</tr></thead>
    <tbody className="divide-y divide-gray-100 bg-white">{rows.map((attribute, index) => <tr key={attribute.id} className={`${index % 2 ? "bg-brand-soft/15" : "bg-white"} divide-x divide-gray-100 transition-colors hover:bg-orange-50/50`}>
      <td className="whitespace-nowrap px-2 py-4 font-medium text-gray-700">{index + 1}</td>
      <td className="px-2 py-4"><strong className="block font-semibold text-gray-800">{attribute.name}</strong></td>
      <td className="px-2 py-4 text-xs leading-5 text-gray-700">{attribute.options?.length ? attribute.options.map((option, optionIndex) => <span key={`${attribute.id}-${option}`} className="mr-1.5">{option}{optionIndex < (attribute.options?.length ?? 0) - 1 ? "," : ""}</span>) : <span className="text-gray-400">—</span>}</td>
      <td className="px-2 py-4 text-xs text-gray-700">Dropdown</td>
      <td className="px-2 py-4 text-xs text-gray-700">{attribute.showInFilter ? <span className="font-medium text-emerald-700">Shown</span> : <span className="text-gray-400">Hidden</span>}</td>
      <td className="whitespace-nowrap px-2 py-4"><button type="button" role="switch" aria-checked={attribute.isPublished} aria-label={`Publish ${attribute.name}`} onClick={() => onTogglePublished(attribute)} className={`relative inline-flex h-6 w-11 cursor-pointer items-center rounded-full transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary ${attribute.isPublished ? "bg-secondary" : "bg-gray-300"}`}><span className={`size-5 rounded-full bg-white shadow-sm transition-transform ${attribute.isPublished ? "translate-x-[22px]" : "translate-x-0.5"}`} /></button></td>
      <td className="whitespace-nowrap px-2 py-4"><div className="flex items-center gap-1"><button type="button" aria-label={`Edit ${attribute.name}`} title="Edit" onClick={() => onEdit(attribute)} className="grid size-8 place-items-center rounded-md text-brand transition hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-brand"><Edit3 size={16} /></button><button type="button" aria-label={`Delete ${attribute.name}`} title="Delete" onClick={() => onDelete(attribute)} className="grid size-8 place-items-center rounded-md text-accent transition hover:bg-orange-50 focus-visible:outline-2 focus-visible:outline-secondary"><Trash2 size={16} /></button></div></td>
    </tr>)}{rows.length === 0 && <EmptyRow columns={7} kind="attributes" />}</tbody>
  </table></div>;
}

function ProductTable({ rows, selected, onToggleSelected, onToggleAll, onTogglePublished }: CatalogTableProps) {
  return <div className="overflow-x-auto"><table className="w-full min-w-[920px] text-left text-sm">
    <thead className="border-b border-gray-200 bg-gray-50 text-[10px] font-bold uppercase tracking-[.12em] text-gray-500"><tr><th className="w-10 px-4 py-3"><input type="checkbox" className="size-4 accent-brand" aria-label="Select all products on this page" checked={rows.length > 0 && rows.every((row) => selected.includes(row.id))} onChange={onToggleAll} /></th><th className="px-3 py-3">Product</th><th className="px-3 py-3">Category / Brand</th><th className="px-3 py-3">Price</th><th className="px-3 py-3">Stock</th><th className="px-3 py-3">Status</th><th className="px-4 py-3 text-right">Visibility</th></tr></thead>
    <tbody className="divide-y divide-gray-100">{rows.map((row) => <tr key={row.id} className="transition hover:bg-gray-50/70"><td className="px-4 py-3"><input type="checkbox" className="size-4 accent-brand" aria-label={`Select ${row.name}`} checked={selected.includes(row.id)} onChange={() => onToggleSelected(row.id)} /></td><td className="px-3 py-3"><div className="flex items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand"><Box size={18} /></span><div><strong className="block text-sm font-semibold text-gray-800">{row.name}</strong><span className="mt-0.5 block text-[11px] text-gray-400">SKU: {row.sku} · {row.id}</span></div></div></td><td className="px-3 py-3"><span className="block text-xs font-medium text-gray-700">{row.category}</span><span className="mt-1 block text-[11px] text-gray-400">{row.brand}</span></td><td className="whitespace-nowrap px-3 py-3 text-sm font-semibold text-gray-800">{money(row.price)}</td><td className="px-3 py-3"><span className={`font-semibold ${row.stock === 0 ? "text-rose-600" : Number(row.stock) < 8 ? "text-accent" : "text-gray-700"}`}>{row.stock}</span><span className="ml-1 text-xs text-gray-400">units</span></td><td className="px-3 py-3"><StatusPill published={row.isPublished} /></td><td className="px-4 py-3 text-right"><PublishSwitch name={row.name} checked={row.isPublished} onClick={() => onTogglePublished(row)} /></td></tr>)}{rows.length === 0 && <EmptyRow columns={7} kind="products" />}</tbody>
  </table></div>;
}

