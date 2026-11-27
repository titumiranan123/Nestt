import type { FormEvent } from "react";

import AdminDrawer from "@/components/admin/AdminDrawer";

import type { CatalogRecord } from "@/lib/catalog-demo-data";

import { BasicFields } from "./BasicFields";

import { CategoryFields } from "./CategoryFields";

import { AttributeFields } from "./AttributeFields";

import { BrandFields } from "./BrandFields";

import { VisibilityFields } from "./VisibilityFields";

import { SeoFields } from "./SeoFields";

import { DrawerActions } from "./DrawerActions";
import { DrawerLoadState } from "@/components/admin/shared/DrawerLoadState";

type CatalogKind = "products" | "categories" | "attributes" | "brands";

export default function CatalogFormDrawer({ kind, singular, open, editing, rows, form, optionText, onOptionText, onChange, onClose, onSubmit, onUploadPending, isSaving = false, submitError = "", isLoading = false, loadError = "", onRetry }: {
  kind: CatalogKind;
  singular: string;
  open: boolean;
  editing: CatalogRecord | null;
  rows: CatalogRecord[];
  form: CatalogRecord;
  optionText: string;
  onOptionText: (value: string) => void;
  onChange: (key: keyof CatalogRecord, value: string | boolean | number) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onUploadPending?: (pending: boolean) => void;
  isSaving?: boolean;
  submitError?: string;
  isLoading?: boolean;
  loadError?: string;
  onRetry?: () => void;
}) {
  const description = kind === "attributes" ? "Set the attribute details, options, and filter visibility." : kind === "categories" ? "Set category details, hierarchy, image, and search metadata." : "Set brand profile, verification, and storefront visibility.";
  return <AdminDrawer open={open} onClose={onClose} title={`${editing ? "Edit" : "Create"} ${singular}`} description={description} className={kind === "categories" ? "brand-drawer category-drawer" : kind === "brands" ? "brand-drawer" : ""}>
    {isLoading || loadError ? <DrawerLoadState label={`Loading ${singular.toLowerCase()} details`} error={loadError} onRetry={onRetry ?? (() => {})} /> : <form onSubmit={onSubmit} className="flex min-h-full flex-col">
      <div className="flex-1 space-y-5 p-5 sm:p-6">
        <BasicFields singular={singular} form={form} onChange={onChange}/>
        {kind === "categories" && <CategoryFields form={form} rows={rows} onChange={onChange} onUploadPending={onUploadPending ?? (() => {})}/>}
        {kind === "attributes" && <AttributeFields form={form} optionText={optionText} onOptionText={onOptionText} onChange={onChange}/>}
        {kind === "brands" && <BrandFields form={form} onChange={onChange} onUploadPending={onUploadPending ?? (() => {})}/>}
        <VisibilityFields kind={kind} form={form} onChange={onChange}/>
        {kind === "brands" && <SeoFields prefix="brand" form={form} onChange={onChange}/>}
        {submitError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{submitError}</p>}
      </div>
      <DrawerActions editing={Boolean(editing)} singular={singular} onClose={onClose} isSaving={isSaving}/>
    </form>}
  </AdminDrawer>;
}
