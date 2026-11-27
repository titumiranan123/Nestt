"use client";

import { useDebounce, useGetData } from "@/features/catalog-groups/hooks";
import {
  catalogImageSrc,
  catalogRequest,
  listBundleCategoryOptions,
  type CatalogPage,
} from "@/features/catalog-groups/api";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CatalogLoadState } from "@/components/admin/catalog-groups/CatalogListControls";
import { Plus, Save, Search, Trash2 } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import ImageUploaderMultiple, {
  type BundleImage,
} from "@/components/admin/catalog-groups/BundleImages";
import { toastError, toastSuccess } from "@/lib/alert";
import { getErrorMessage } from "@/lib/api/errors";

type ProductListItem = {
  id: string;
  name: string;
  slug: string;
  category?: { id: string; name: string; slug: string } | null;
  defaultVariant?: {
    id?: string;
    sku?: string | null;
    price?: number | string | null;
    comparePrice?: number | null;
    stock?: number | null;
    stockQty?: number | null;
    stockStatus?: string | null;
    thumbnail?: { url: string; alt?: string | null } | null;
  } | null;
};
type BundleItemInput = {
  variationId: string;
  label: string;
  quantity: NumericInputValue;
  overridePrice: NumericInputValue;
};
type PriceInput = number | string | null | undefined;
type NumericInputValue = number | "";
type BundleFormState = {
  sku: string;
  name: string;
  slug: string;
  subtitle: string;
  description: string;
  bundleCategoryId: string;
  originalPrice: NumericInputValue;
  bundlePrice: NumericInputValue;
  savings: string;
  discountPercent: string;
  saleBundlePrice: NumericInputValue;
  saleStartAt: string;
  saleEndAt: string;
  metaTitle: string;
  metaDescription: string;
  publishedAt: string;
  isActive: boolean;
  isPublished: boolean;
  isAvailable: boolean;
  isFeatured: boolean;
  isOnSale: boolean;
};
export type BundleFormData = {
  id?: string;
  sku?: string;
  name?: string;
  slug?: string;
  subtitle?: string | null;
  description?: string | null;
  originalPrice?: PriceInput;
  bundlePrice?: PriceInput;
  savings?: PriceInput;
  discountPercent?: PriceInput;
  saleBundlePrice?: PriceInput;
  saleStartAt?: string | null;
  saleEndAt?: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  isActive?: boolean;
  isPublished?: boolean;
  isOnSale?: boolean;
  isFeatured?: boolean;
  isAvailable?: boolean;
  bundleCategoryId?: string;
  bundleCategory?: { id: string };
  publishedAt?: string | null;
  items?: Array<{
    variantId: string;
    quantity: number;
    sortOrder: number;
    overridePrice?: number | string | null;
    variant?: { sku?: string; name?: string; product?: { name?: string } };
  }>;
  media?: BundleImage[];
};

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const generateBundleSKU = (value: string) => {
  const prefix =
    value
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 6) || "BUNDLE";
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}-${suffix}`;
};

const toNumber = (value: PriceInput, fallback = 0) => {
  if (!String(value ?? "").trim()) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const toNumericInputValue = (value?: PriceInput): NumericInputValue => {
  const trimmed = String(value ?? "").trim();
  if (!trimmed) return "";

  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : "";
};

const toDisplayNumberString = (value?: PriceInput) => {
  const trimmed = String(value ?? "").trim();
  return trimmed || "";
};

const toInputDate = (value?: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
};

const toOptionalNumber = (value?: PriceInput) => {
  const trimmed = String(value ?? "").trim();
  if (!trimmed) return null;

  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
};

const toDateTime = (value?: string | null) => {
  const trimmed = String(value ?? "").trim();
  if (!trimmed) return null;

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

type BundlePricingInput = {
  originalPrice: PriceInput;
  bundlePrice: PriceInput;
  saleBundlePrice: PriceInput;
  saleStartAt: string;
  saleEndAt: string;
  isOnSale: boolean;
};

type BundlePricingResult = {
  originalPrice: number;
  bundlePrice: number;
  saleBundlePrice: number | null;
  effectivePrice: number;
  savings: number;
  discountPercent: number;
  saleActive: boolean;
};

/**
 * Effective Price Model:
 * the customer-facing discount always follows the price a buyer would
 * actually pay right now. That means saleBundlePrice only counts when the
 * sale is active; otherwise bundlePrice is the fallback source.
 */
const calculateBundlePricing = (
  input: BundlePricingInput,
  now = new Date(),
): BundlePricingResult => {
  const originalPrice = Math.max(0, toNumber(input.originalPrice));
  const bundlePrice = Math.max(0, toNumber(input.bundlePrice));
  const saleBundlePrice = toOptionalNumber(input.saleBundlePrice);
  const saleStartAt = toDateTime(input.saleStartAt);
  const saleEndAt = toDateTime(input.saleEndAt);
  const saleActive =
    input.isOnSale &&
    saleBundlePrice !== null &&
    (saleStartAt === null || saleStartAt <= now) &&
    (saleEndAt === null || saleEndAt >= now);

  const effectivePrice =
    saleActive && saleBundlePrice !== null ? saleBundlePrice : bundlePrice;
  const savings = Math.max(originalPrice - effectivePrice, 0);
  const discountPercent =
    originalPrice > 0
      ? Math.max(0, Number(((savings / originalPrice) * 100).toFixed(2)))
      : 0;

  return {
    originalPrice,
    bundlePrice,
    saleBundlePrice,
    effectivePrice: Number(effectivePrice.toFixed(2)),
    savings: Number(savings.toFixed(2)),
    discountPercent,
    saleActive,
  };
};

const slugifyQuery = (value: string) =>
  value.trim().toLowerCase().replace(/\s+/g, " ");

const productLabel = (product: ProductListItem) => {
  const sku = product.defaultVariant?.sku;
  return sku ? `${product.name} (${sku})` : product.name || "Product";
};

const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const highlightText = (text: string, query: string) => {
  const normalizedQuery = slugifyQuery(query);
  if (!normalizedQuery) return text;

  const tokens = normalizedQuery
    .split(/\s+/)
    .map((token) => token.trim())
    .filter(Boolean);

  if (!tokens.length) return text;

  const pattern = tokens.map(escapeRegex).join("|");
  const splitRegex = new RegExp(`(${pattern})`, "ig");
  const matchRegex = new RegExp(`^(${pattern})$`, "i");
  const parts = text.split(splitRegex);

  return parts.map((part, index) =>
    matchRegex.test(part) ? (
      <mark
        key={`${part}-${index}`}
        className="rounded bg-amber-200/80 px-0.5 text-inherit"
      >
        {part}
      </mark>
    ) : (
      <span key={`${part}-${index}`}>{part}</span>
    ),
  );
};

export default function CreateBundleForm({
  initialData,
}: {
  initialData?: BundleFormData;
}) {
  const router = useRouter();
  const isEditMode = Boolean(initialData?.id);
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [productSearchInput, setProductSearchInput] = useState("");
  const debouncedProductSearch = useDebounce(productSearchInput, 250);
  const [form, setForm] = useState<BundleFormState>({
    sku: initialData?.sku ?? "",
    name: initialData?.name ?? "",
    slug: initialData?.slug ?? "",
    subtitle: initialData?.subtitle ?? "",
    description: initialData?.description ?? "",
    bundleCategoryId:
      initialData?.bundleCategoryId ?? initialData?.bundleCategory?.id ?? "",
    originalPrice: toNumericInputValue(initialData?.originalPrice),
    bundlePrice: toNumericInputValue(initialData?.bundlePrice),
    savings: toDisplayNumberString(initialData?.savings),
    discountPercent: toDisplayNumberString(initialData?.discountPercent),
    saleBundlePrice: toNumericInputValue(initialData?.saleBundlePrice),
    saleStartAt: toInputDate(initialData?.saleStartAt),
    saleEndAt: toInputDate(initialData?.saleEndAt),
    metaTitle: initialData?.metaTitle ?? "",
    metaDescription: initialData?.metaDescription ?? "",
    publishedAt: toInputDate(initialData?.publishedAt),
    isActive: initialData?.isActive ?? true,
    isPublished: initialData?.isPublished ?? false,
    isAvailable: initialData?.isAvailable ?? true,
    isFeatured: initialData?.isFeatured ?? false,
    isOnSale: initialData?.isOnSale ?? false,
  });
  const [items, setItems] = useState<BundleItemInput[]>(
    (initialData?.items ?? []).map((item, index) => ({
      variationId: item.variantId,
      label:
        item.variant?.product?.name || item.variant?.name
          ? `${item.variant?.product?.name ?? item.variant?.name} (${item.variant?.sku ?? "SKU"})`
          : (item.variant?.sku ?? `Variant ${index + 1}`),
      quantity: toNumericInputValue(item.quantity ?? 1),
      overridePrice: toNumericInputValue(item.overridePrice),
    })),
  );
  const [media, setMedia] = useState<BundleImage[]>(
    [...(initialData?.media ?? [])]
      .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
      .map((item, index) => ({
        url: item.url,
        type: item.type,
        alt: item.alt ?? "",
        position: item.position ?? index,
        isPrimary: item.isPrimary ?? index === 0,
      })),
  );

  const selectedProductVariantIds = useMemo(
    () => new Set(items.map((item) => item.variationId).filter(Boolean)),
    [items],
  );
  const categoryQuery = useQuery({
    queryKey: ["bundle-categories", "bundle-editor"],
    queryFn: ({ signal }) => listBundleCategoryOptions(signal),
    meta: { silent: true },
  });
  const categoryOptions =
    categoryQuery.data?.filter(
      (option) =>
        option.isActive || option.id === initialData?.bundleCategoryId,
    ) ?? [];
  const loading = categoryQuery.isPending;
  const normalizedProductSearch = useMemo(
    () => slugifyQuery(debouncedProductSearch).replace(/\s+/g, " "),
    [debouncedProductSearch],
  );
  const suggestionQuery = useGetData<CatalogPage<ProductListItem>>({
    queryKey: ["bundle-product-suggestions"],
    url: "/admin/catalog-products?limit=10&page=1",
  });
  const searchQuery = useGetData<CatalogPage<ProductListItem>>({
    queryKey: ["bundle-product-search", normalizedProductSearch],
    url: `/admin/catalog-products?limit=20&page=1${
      normalizedProductSearch
        ? `&search=${encodeURIComponent(normalizedProductSearch.slice(0, 255))}`
        : ""
    }`,
    enabled: normalizedProductSearch.length > 0,
  });
  const suggestionProducts = useMemo(
    () => suggestionQuery.data?.items ?? [],
    [suggestionQuery.data],
  );
  const searchProducts = useMemo(
    () => searchQuery.data?.items ?? [],
    [searchQuery.data],
  );
  const productOptions = normalizedProductSearch
    ? searchProducts.length > 0
      ? searchProducts
      : suggestionProducts
    : suggestionProducts;
  const productError = normalizedProductSearch
    ? searchQuery.error
    : suggestionQuery.error;
  const showSuggestionFallback = Boolean(
    normalizedProductSearch &&
    searchProducts.length === 0 &&
    suggestionProducts.length > 0,
  );
  const pricing = useMemo(
    () =>
      calculateBundlePricing({
        originalPrice: form.originalPrice,
        bundlePrice: form.bundlePrice,
        saleBundlePrice: form.saleBundlePrice,
        saleStartAt: form.saleStartAt,
        saleEndAt: form.saleEndAt,
        isOnSale: form.isOnSale,
      }),
    [
      form.originalPrice,
      form.bundlePrice,
      form.saleBundlePrice,
      form.saleStartAt,
      form.saleEndAt,
      form.isOnSale,
    ],
  );

  useEffect(() => {
    setForm((prev) => {
      const nextSavings = pricing.savings.toFixed(2);
      const nextDiscount = pricing.discountPercent.toFixed(2);
      if (
        prev.savings === nextSavings &&
        prev.discountPercent === nextDiscount
      ) {
        return prev;
      }

      return {
        ...prev,
        savings: nextSavings,
        discountPercent: nextDiscount,
      };
    });
  }, [pricing.savings, pricing.discountPercent]);

  const updateForm = (patch: Partial<typeof form>) =>
    setForm((prev) => ({ ...prev, ...patch }));

  const handleAutoSku = () => {
    updateForm({ sku: generateBundleSKU(form.name || "BUNDLE") });
  };

  const resetProductSearch = () => {
    setProductSearchInput("");
  };

  const addProduct = (product: ProductListItem) => {
    const variantId = product.defaultVariant?.id ?? "";

    if (!variantId) {
      toastError("This product has no default variant");
      return;
    }
    if (selectedProductVariantIds.has(variantId)) {
      toastError("Product already added to bundle");
      return;
    }
    setItems((prev) => [
      ...prev,
      {
        variationId: variantId,
        label: productLabel(product),
        quantity: 1,
        overridePrice: "",
      },
    ]);
  };

  const buildPayload = () => {
    if (!form.name.trim()) return (toastError("Bundle name is required"), null);
    if (!form.sku.trim()) return (toastError("Bundle SKU is required"), null);
    if (!form.slug.trim()) return (toastError("Bundle slug is required"), null);
    if (!form.bundleCategoryId)
      return (toastError("Bundle category is required"), null);
    if (form.originalPrice === "" || form.bundlePrice === "")
      return (toastError("Original and bundle price are required"), null);

    return {
      sku: form.sku,
      name: form.name,
      slug: form.slug,
      subtitle: form.subtitle || null,
      description: form.description || null,
      bundleCategoryId: form.bundleCategoryId,
      originalPrice: pricing.originalPrice,
      bundlePrice: pricing.bundlePrice,
      saleBundlePrice: pricing.saleBundlePrice,
      saleStartAt: toDateTime(form.saleStartAt)?.toISOString() ?? null,
      saleEndAt: toDateTime(form.saleEndAt)?.toISOString() ?? null,
      metaTitle: form.metaTitle || null,
      metaDescription: form.metaDescription || null,
      publishedAt: toDateTime(form.publishedAt)?.toISOString() ?? null,
      isActive: form.isActive,
      isPublished: form.isPublished,
      isAvailable: form.isAvailable,
      isFeatured: form.isFeatured,
      isOnSale: form.isOnSale,
    };
  };

  const saveBundle = async () => {
    if (saving || uploading) return;
    const fields = buildPayload();
    if (!fields) return;
    const hasPrimaryImage = media.some((item) => item.isPrimary);
    const payload = {
      ...fields,
      items: items.map((item, sortOrder) => ({
        variationId: item.variationId,
        quantity: toNumber(item.quantity, 1),
        sortOrder,
        overridePrice: toOptionalNumber(item.overridePrice),
      })),
      media: media.map((item, position) => ({
        url: item.url,
        type: item.type === "video" ? "VIDEO" : "IMAGE",
        alt: item.alt || null,
        isPrimary: hasPrimaryImage ? !!item.isPrimary : position === 0,
        position,
      })),
    };

    setSaving(true);
    try {
      if (initialData?.id) {
        await catalogRequest(
          "PATCH",
          `/admin/bundles/${initialData.id}`,
          payload,
        );
      } else {
        await catalogRequest("POST", "/admin/bundles", payload);
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["bundles"] }),
        queryClient.invalidateQueries({ queryKey: ["bundle-categories"] }),
      ]);
      toastSuccess(
        isEditMode
          ? "Bundle updated successfully"
          : "Bundle created successfully",
      );
      router.push("/admin/bundels");
    } catch (error) {
      toastError(getErrorMessage(error, "Failed to save bundle"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="">
      {categoryQuery.isError && (
        <CatalogLoadState
          error={categoryQuery.error}
          retry={() => void categoryQuery.refetch()}
        />
      )}
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-accent">
            Bundle workspace
          </p>
          <h1 className="text-2xl font-bold">
            {isEditMode ? "Edit bundle" : "Create bundle"}
          </h1>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => router.push("/admin/bundels")}
            className="admin-btn-secondary"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={saveBundle}
            disabled={saving || loading || uploading || categoryQuery.isError}
            className="admin-btn-primary"
          >
            <Save size={16} /> {saving ? "Saving..." : "Save Bundle"}
          </button>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <section className="admin-card overflow-hidden">
            <div className="admin-section-header">
              <h2 className="admin-section-title">Bundle Details</h2>
            </div>
            <div className="grid gap-5 p-5 md:grid-cols-2">
              <Field
                label="Bundle Name"
                value={form.name}
                onChange={(name) =>
                  updateForm({
                    name,
                    slug: slugify(name),
                    metaTitle: form.metaTitle || name,
                  })
                }
                required
              />
              <div>
                <Label required>SKU</Label>
                <div className="flex gap-2">
                  <input
                    value={form.sku}
                    onChange={(event) =>
                      updateForm({ sku: event.target.value })
                    }
                    className="admin-input"
                    required
                    aria-label="SKU"
                    placeholder="Auto generated or custom SKU"
                  />
                  <button
                    type="button"
                    onClick={handleAutoSku}
                    className="admin-btn-secondary whitespace-nowrap px-4"
                  >
                    Auto
                  </button>
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  Click Auto to generate a unique SKU from the bundle name.
                </p>
              </div>
              <Field
                label="Slug"
                value={form.slug}
                onChange={(slug) => updateForm({ slug })}
                required
              />
              <div>
                <Label required>Category</Label>
                <select
                  aria-label="Category"
                  value={form.bundleCategoryId}
                  onChange={(event) =>
                    updateForm({ bundleCategoryId: event.target.value })
                  }
                  className="admin-input"
                  required
                >
                  <option value="">Select category</option>
                  {categoryOptions.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <Field
                  label="Subtitle"
                  value={form.subtitle}
                  onChange={(subtitle) => updateForm({ subtitle })}
                />
              </div>
              <div className="md:col-span-2">
                <TextArea
                  label="Description"
                  value={form.description}
                  onChange={(description) => updateForm({ description })}
                />
              </div>
            </div>
          </section>

          <section className="admin-card overflow-hidden">
            <div className="admin-section-header">
              <h2 className="admin-section-title">Pricing</h2>
              <p className="admin-section-subtitle">
                Savings and discount are derived from the active effective
                price.
              </p>
            </div>
            <div className="grid gap-5 p-5 md:grid-cols-3">
              <NumberField
                label="Original Price"
                value={form.originalPrice}
                onChange={(originalPrice) => updateForm({ originalPrice })}
                required
                min="0"
                step="0.01"
              />
              <NumberField
                label="Bundle Price"
                value={form.bundlePrice}
                onChange={(bundlePrice) => updateForm({ bundlePrice })}
                required
                min="0"
                step="0.01"
              />
              <Field label="Savings" value={form.savings} readOnly />
              <Field label="Discount %" value={form.discountPercent} readOnly />
              <NumberField
                label="Sale Bundle Price"
                value={form.saleBundlePrice}
                onChange={(saleBundlePrice) => updateForm({ saleBundlePrice })}
                min="0"
                step="0.01"
              />
              <Field
                label="Sale Start"
                type="datetime-local"
                value={form.saleStartAt}
                onChange={(saleStartAt) => updateForm({ saleStartAt })}
              />
              <Field
                label="Sale End"
                type="datetime-local"
                value={form.saleEndAt}
                onChange={(saleEndAt) => updateForm({ saleEndAt })}
              />
            </div>
          </section>

          <section className="admin-card overflow-hidden">
            <div className="admin-section-header">
              <h2 className="admin-section-title">Bundle Items</h2>
              <p className="admin-section-subtitle">
                Select products and add their default variant to this bundle.
              </p>
            </div>
            <div className="grid gap-5 p-5 lg:grid-cols-[1fr_360px]">
              <div className="space-y-3">
                {items.length ? (
                  items.map((item, index) => (
                    <div
                      key={item.variationId || index}
                      className="rounded-lg border border-[var(--line)] bg-white p-3"
                    >
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold">
                            {item.label || item.variationId}
                          </p>
                          <p className="text-xs text-gray-500">
                            {item.variationId}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setItems((prev) =>
                              prev.filter(
                                (_, itemIndex) => itemIndex !== index,
                              ),
                            )
                          }
                          className="rounded-lg border border-red-200 px-3 py-2 text-red-600"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <div className="grid gap-3 md:grid-cols-2">
                        <NumberField
                          label="Quantity"
                          value={item.quantity}
                          onChange={(quantity) =>
                            setItems((prev) =>
                              prev.map((entry, itemIndex) =>
                                itemIndex === index
                                  ? { ...entry, quantity }
                                  : entry,
                              ),
                            )
                          }
                          min="1"
                          step="1"
                        />
                        <NumberField
                          label="Override Price"
                          value={item.overridePrice}
                          onChange={(overridePrice) =>
                            setItems((prev) =>
                              prev.map((entry, itemIndex) =>
                                itemIndex === index
                                  ? { ...entry, overridePrice }
                                  : entry,
                              ),
                            )
                          }
                          min="0"
                          step="0.01"
                        />
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="rounded-lg border border-dashed border-[#ffd8d3] p-8 text-center text-gray-500">
                    No bundle items added yet.
                  </div>
                )}
              </div>
              <div className="rounded-lg bg-[#fff8f7] p-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h3 className="font-semibold">
                    {normalizedProductSearch
                      ? "Search Results"
                      : "Suggested Products"}
                  </h3>
                  <button
                    type="button"
                    onClick={resetProductSearch}
                    className="text-xs font-semibold text-accent hover:underline"
                  >
                    Reset
                  </button>
                </div>

                <div className="space-y-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                      value={productSearchInput}
                      onChange={(event) =>
                        setProductSearchInput(event.target.value)
                      }
                      placeholder="Search by product name, SKU, category, or slug"
                      className="admin-input pl-10"
                    />
                  </div>
                  <p className="text-xs text-gray-500">
                    Live search with partial match and smart backend matching.
                  </p>
                </div>

                {productError && (
                  <p role="alert" className="mb-2 text-sm text-red-600">
                    {getErrorMessage(productError)}
                  </p>
                )}
                <div className="mt-4 max-h-[420px] space-y-2 overflow-y-auto">
                  {suggestionQuery.isLoading || searchQuery.isLoading ? (
                    <div className="rounded-lg border border-dashed border-[#ffd8d3] bg-white p-4 text-sm text-gray-500">
                      Loading products...
                    </div>
                  ) : productOptions.length > 0 ? (
                    <>
                      {showSuggestionFallback ? (
                        <div className="mb-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700">
                          No direct match found. Showing suggested products
                          instead.
                        </div>
                      ) : normalizedProductSearch ? (
                        <div className="mb-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700">
                          Showing best matches for "{normalizedProductSearch}".
                        </div>
                      ) : null}
                      {productOptions.map((product) => {
                        const variantId = product.defaultVariant?.id ?? "";
                        const alreadyAdded = Boolean(
                          variantId && selectedProductVariantIds.has(variantId),
                        );

                        return (
                          <button
                            key={product.id}
                            type="button"
                            onClick={() => addProduct(product)}
                            disabled={alreadyAdded}
                            className={`w-full rounded-lg border bg-white px-3 py-2 text-left text-sm transition ${
                              alreadyAdded
                                ? "cursor-not-allowed border-green-200 opacity-70"
                                : "border-[var(--line)] hover:bg-white/70"
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[var(--line)] bg-[#fff8f7]">
                                {product.defaultVariant?.thumbnail?.url ? (
                                  <Image
                                    src={catalogImageSrc(
                                      product.defaultVariant.thumbnail.url,
                                    )}
                                    alt={
                                      product.defaultVariant.thumbnail.alt ??
                                      product.name
                                    }
                                    fill
                                    className="object-cover"
                                    sizes="48px"
                                    unoptimized
                                  />
                                ) : (
                                  <div className="flex h-full items-center justify-center text-[10px] font-semibold uppercase tracking-wide text-accent/60">
                                    No img
                                  </div>
                                )}
                              </div>

                              <div className="min-w-0 flex-1">
                                <p className="line-clamp-1 font-semibold text-gray-950">
                                  {highlightText(
                                    product.name,
                                    normalizedProductSearch,
                                  )}
                                </p>
                                <p className="mt-0.5 text-xs text-gray-500">
                                  {highlightText(
                                    product.category?.name ?? "No category",
                                    normalizedProductSearch,
                                  )}
                                </p>
                                <p className="mt-0.5 text-xs text-gray-400">
                                  {highlightText(
                                    product.defaultVariant?.sku ??
                                      "No default SKU",
                                    normalizedProductSearch,
                                  )}
                                </p>
                              </div>

                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                                  alreadyAdded
                                    ? "bg-green-50 text-green-700"
                                    : "bg-accent text-white"
                                }`}
                              >
                                {alreadyAdded ? (
                                  "Added"
                                ) : (
                                  <>
                                    <Plus size={12} /> Add
                                  </>
                                )}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </>
                  ) : (
                    <div className="rounded-lg border border-dashed border-[#ffd8d3] bg-white p-4 text-sm text-gray-500">
                      No products found
                      {normalizedProductSearch
                        ? ` for "${normalizedProductSearch}"`
                        : ""}
                      .
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          <section className="admin-card overflow-hidden">
            <div className="p-5">
              <ImageUploaderMultiple
                title="Bundle Images"
                value={media}
                onChange={(images) => setMedia(images)}
                maxFiles={8}
                onPendingChange={setUploading}
              />
            </div>
          </section>

          <section className="admin-card overflow-hidden">
            <div className="admin-section-header">
              <h2 className="admin-section-title">SEO</h2>
            </div>
            <div className="grid gap-5 p-5 md:grid-cols-2">
              <Field
                label="Meta Title"
                value={form.metaTitle}
                onChange={(metaTitle) => updateForm({ metaTitle })}
              />
              <div className="md:col-span-2">
                <TextArea
                  label="Meta Description"
                  value={form.metaDescription}
                  onChange={(metaDescription) =>
                    updateForm({ metaDescription })
                  }
                />
              </div>
            </div>
          </section>
        </div>

        <aside className="space-y-5 xl:sticky xl:top-5 xl:self-start">
          <section className="admin-card p-5">
            <h2 className="admin-section-title mb-3">Status</h2>
            <Toggle
              label="Active"
              checked={form.isActive}
              onChange={(isActive) => updateForm({ isActive })}
            />
            <Toggle
              label="Published"
              checked={form.isPublished}
              onChange={(isPublished) => updateForm({ isPublished })}
            />
            <Toggle
              label="Available"
              checked={form.isAvailable}
              onChange={(isAvailable) => updateForm({ isAvailable })}
            />
            <Toggle
              label="Featured"
              checked={form.isFeatured}
              onChange={(isFeatured) => updateForm({ isFeatured })}
            />
            <Toggle
              label="On Sale"
              checked={form.isOnSale}
              onChange={(isOnSale) => updateForm({ isOnSale })}
            />
          </section>
          <section className="admin-card p-5">
            <h2 className="admin-section-title mb-3">Summary</h2>
            <Summary label="Items" value={String(items.length)} />
            <Summary label="Images" value={String(media.length)} />
            <Summary
              label="Bundle Price"
              value={`Tk. ${toNumber(form.bundlePrice).toLocaleString()}`}
            />
            <Summary
              label="Effective Price"
              value={`Tk. ${pricing.effectivePrice.toLocaleString()}`}
            />
            <Summary
              label="Savings"
              value={`Tk. ${pricing.savings.toLocaleString()}`}
            />
            <Summary
              label="Discount %"
              value={`${pricing.discountPercent.toFixed(2)}%`}
            />
          </section>
        </aside>
      </div>
    </div>
  );
}

function Label({
  children,
  required,
}: {
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <span className="mb-2 block text-sm font-semibold text-gray-700">
      {children}
      {required ? (
        <span aria-hidden="true" className="ml-1 text-accent">
          *
        </span>
      ) : null}
    </span>
  );
}

function Field({
  label,
  value,
  onChange,
  required,
  type = "text",
  readOnly = false,
  min,
  step,
}: {
  label: string;
  value: string | number | null | undefined;
  onChange?: (value: string) => void;
  required?: boolean;
  type?: string;
  readOnly?: boolean;
  min?: string;
  step?: string;
}) {
  return (
    <label className="block">
      <Label required={required}>{label}</Label>
      <input
        type={type}
        min={min}
        step={step}
        inputMode={type === "number" ? "decimal" : undefined}
        required={required}
        value={value ?? ""}
        readOnly={readOnly}
        onChange={
          readOnly || !onChange
            ? undefined
            : (event) => onChange(event.target.value)
        }
        className="admin-input"
      />
    </label>
  );
}

function NumberField({
  label,
  value,
  onChange,
  required,
  min = "0",
  step = "0.01",
}: {
  label: string;
  value: NumericInputValue;
  onChange: (value: NumericInputValue) => void;
  required?: boolean;
  min?: string;
  step?: string;
}) {
  return (
    <label className="block">
      <Label required={required}>{label}</Label>
      <input
        type="number"
        min={min}
        step={step}
        inputMode="decimal"
        required={required}
        value={value}
        onChange={(event) => {
          const raw = event.target.value.trim();
          if (!raw) {
            onChange("");
            return;
          }

          const parsed = Number(raw);
          onChange(Number.isFinite(parsed) ? parsed : "");
        }}
        className="admin-input"
      />
    </label>
  );
}

function TextArea({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <Label>{label}</Label>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={4}
        className="admin-textarea"
      />
    </label>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between border-b admin-subtle-divider py-2 text-left last:border-b-0"
    >
      <span className="text-sm font-medium text-gray-700">{label}</span>
      <span
        className={`relative h-5 w-10 rounded-full transition ${checked ? "bg-accent" : "bg-gray-300"}`}
      >
        <span
          className={`absolute top-1 h-3 w-3 rounded-full bg-white transition ${checked ? "left-6" : "left-1"}`}
        />
      </span>
    </button>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b admin-subtle-divider py-2 last:border-b-0">
      <span className="text-sm text-gray-500">{label}</span>
      <span className="text-sm font-semibold text-gray-950">{value}</span>
    </div>
  );
}
