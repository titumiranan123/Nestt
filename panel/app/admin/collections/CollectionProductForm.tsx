"use client";

import { type CSSProperties, useEffect, useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import {
  DragDropContext,
  Droppable,
  Draggable,
  type DropResult,
} from "@hello-pangea/dnd";
import Image from "next/image";
import { toastError, toastSuccess } from "@/lib/alert";
import { getErrorMessage } from "@/lib/api/errors";
import { GripVertical, PackageSearch, SearchIcon, X } from "lucide-react";
import { useDebounce, useGetData } from "@/features/catalog-groups/hooks";
import {
  catalogRequest,
  catalogImageSrc,
  type CatalogPage,
} from "@/features/catalog-groups/api";
import { CatalogLoadState } from "@/components/admin/catalog-groups/CatalogListControls";
import { useQueryClient } from "@tanstack/react-query";

// ─── Types ───────────────────────────────────────────────────────────────────

interface Category {
  id: string;
  name: string;
  parentId?: string | null;
}

interface Product {
  id: string;
  name: string;
  sku?: string;
  defaultVariant?: { sku?: string };
  categoryId?: string;
  category?: {
    id?: string;
    name?: string;
    slug?: string;
  };
  image?: string;
}

interface AssignedProduct {
  productId: string;
  sortOrder: number;
  product: Product;
}

interface FormValues {
  assignedProducts: AssignedProduct[];
}

interface CollectionProductFormProps {
  collectionId: string;
  onSuccess?: () => void;
}

const normalizeSearchQuery = (value: string) =>
  value.trim().toLowerCase().replace(/\s+/g, " ");

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

function buildCategoryOptions(
  categories: Category[],
  parentId: string | null = null,
  level = 0,
): Category[] {
  return categories
    .filter((category) => (category.parentId ?? null) === parentId)
    .flatMap((category) => [
      { ...category, name: `${"— ".repeat(level)}${category.name}` },
      ...buildCategoryOptions(categories, category.id, level + 1),
    ]);
}

export default function CollectionProductForm({
  collectionId,
  onSuccess,
}: CollectionProductFormProps) {
  const queryClient = useQueryClient();
  const assignmentKey = ["collection-products", collectionId] as const;
  const assignmentUrl = `/admin/collections/${collectionId}/products`;
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const debouncedSearch = useDebounce<string>(searchTerm, 400);
  const normalizedSearch = normalizeSearchQuery(debouncedSearch);

  const { control, handleSubmit, reset, formState } = useForm<FormValues>({
    defaultValues: { assignedProducts: [] },
  });

  const { fields, append, remove, move } = useFieldArray({
    control,
    name: "assignedProducts",
  });

  const assigned = useGetData<{ items: AssignedProduct[] }>({
    queryKey: assignmentKey,
    url: assignmentUrl,
  });
  const assignedData = assigned.data;
  const isDirty = formState.isDirty;

  useEffect(() => {
    if (assignedData && !isDirty)
      reset({ assignedProducts: assignedData.items });
  }, [assignedData, isDirty, reset]);

  const productQueryParams = new URLSearchParams({ limit: "100" });
  if (normalizedSearch)
    productQueryParams.set("search", normalizedSearch.slice(0, 255));
  if (selectedCategory) {
    productQueryParams.set("categoryId", selectedCategory);
    productQueryParams.set("includeChildren", "true");
  }

  const {
    data: allProductsRaw,
    isLoading: loadingProducts,
    error: lookupError,
  } = useGetData<CatalogPage<Product>>({
    queryKey: ["catalog-products", productQueryParams.toString()],
    url: `/admin/catalog-products?${productQueryParams.toString()}`,
  });

  const {
    data: categoriesRaw,
    isLoading: loadingCategories,
    error: categoryError,
  } = useGetData<Category[]>({
    queryKey: ["categories"],
    url: "/admin/categories",
  });

  const products: Product[] = allProductsRaw?.items ?? [];
  const categories = categoriesRaw ?? [];
  const categoryOptions = buildCategoryOptions(categories);
  const assignedIds = new Set(fields.map((field) => field.productId));
  const unassignedProducts = products.filter(
    (product) => !assignedIds.has(product.id),
  );

  // ─── Handlers ──────────────────────────────────────────────────────────────

  const addProduct = (product: Product): void => {
    append({ productId: product.id, sortOrder: fields.length, product });
  };

  const onDragEnd = (result: DropResult) => {
    if (result.destination && !isSubmitting)
      move(result.source.index, result.destination.index);
  };

  const onSubmit = async (data: FormValues) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const payload = data.assignedProducts.map((item, sortOrder) => ({
        productId: item.productId,
        sortOrder,
      }));
      const saved = await catalogRequest<{ items: AssignedProduct[] }>(
        "POST",
        assignmentUrl,
        { products: payload },
      );
      queryClient.setQueryData(assignmentKey, saved);
      reset({ assignedProducts: saved.items });
      void queryClient.invalidateQueries({ queryKey: ["collections"] });
      void toastSuccess("Products updated successfully");
      onSuccess?.();
    } catch (error) {
      void toastError(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (assigned.isError) {
    return (
      <CatalogLoadState
        error={assigned.error}
        retry={() => void assigned.refetch()}
      />
    );
  }

  if (categoryError) return <CatalogLoadState error={categoryError} />;

  if (assigned.isPending || loadingCategories) {
    return (
      <div className="rounded-sm border border-neutral-200 bg-white p-10 text-center text-sm text-neutral-500">
        Loading products…
      </div>
    );
  }

  return (
    <div className="overflow-hidden border border-neutral-200 bg-white shadow-none">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 border-b border-neutral-200 px-6 py-4">
        <div>
          <h2 className="text-base font-semibold text-neutral-900">
            Products in this collection
          </h2>
          <p className="mt-0.5 text-sm text-neutral-500">
            Drag to reorder, search below to add more.
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
          {fields.length} product{fields.length === 1 ? "" : "s"}
        </span>
      </div>

      {/* Assigned products */}
      <DragDropContext onDragEnd={onDragEnd}>
        <Droppable droppableId="products">
          {(provided) => (
            <div
              {...provided.droppableProps}
              ref={provided.innerRef}
              className="divide-y divide-neutral-100"
            >
              {fields.length === 0 ? (
                <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
                  <PackageSearch className="h-8 w-8 text-neutral-300" />
                  <p className="text-sm font-semibold text-neutral-700">
                    No products yet
                  </p>
                  <p className="text-xs text-neutral-500">
                    Search below to add the first one.
                  </p>
                </div>
              ) : (
                fields.map((field, index) => (
                  <Draggable
                    key={field.id}
                    draggableId={field.id}
                    index={index}
                  >
                    {(provided, snapshot) => {
                      const { style, ...draggableProps } =
                        provided.draggableProps;
                      return (
                        <div
                          ref={provided.innerRef}
                          {...draggableProps}
                          style={style as CSSProperties | undefined}
                          className={`flex items-center gap-3 px-4 py-3 sm:px-6 ${
                            snapshot.isDragging
                              ? "bg-orange-50"
                              : "bg-white hover:bg-neutral-50"
                          }`}
                        >
                          <div
                            {...provided.dragHandleProps}
                            className="cursor-grab text-neutral-300 hover:text-neutral-500"
                          >
                            <GripVertical className="h-4 w-4" />
                          </div>

                          {field.product?.image ? (
                            <Image
                              src={catalogImageSrc(field.product.image)}
                              alt={field.product?.name ?? "Product image"}
                              width={40}
                              height={40}
                              className="h-10 w-10 shrink-0 rounded-lg object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-xs font-semibold text-neutral-400">
                              {initials(field.product?.name ?? "?")}
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-neutral-900">
                              {field.product?.name ??
                                `Product ID: ${field.productId}`}
                            </p>
                            <p className="text-xs text-neutral-500">
                              SKU:{" "}
                              {field.product?.sku ??
                                field.product?.defaultVariant?.sku ??
                                "—"}
                            </p>
                          </div>

                          <span className="shrink-0 rounded-md bg-neutral-100 px-2 py-1 text-xs font-semibold text-neutral-500">
                            #{index + 1}
                          </span>

                          <button
                            type="button"
                            onClick={() => remove(index)}
                            disabled={isSubmitting}
                            className="shrink-0 rounded-md p-1.5 text-neutral-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      );
                    }}
                  </Draggable>
                ))
              )}
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      </DragDropContext>

      {/* Search & filter */}
      <div className="border-t border-neutral-200 bg-neutral-50 p-6">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              placeholder="Search by name or SKU…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-lg border border-neutral-300 bg-white py-2.5 pl-9 pr-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-100"
            />
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-sm text-neutral-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-100 sm:w-56"
          >
            <option value="">All categories</option>
            {categoryOptions.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="max-h-72 overflow-y-auto rounded-lg border border-neutral-200 bg-white [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-neutral-300 [&::-webkit-scrollbar-track]:bg-transparent">
          {lookupError ? (
            <p role="alert" className="p-4 text-sm text-red-600">
              {getErrorMessage(lookupError)}
            </p>
          ) : loadingProducts ? (
            <div className="p-4 text-sm text-neutral-500">Searching…</div>
          ) : unassignedProducts.length === 0 ? (
            <div className="p-4 text-sm text-neutral-500">
              No products found
            </div>
          ) : (
            <div className="divide-y divide-neutral-100">
              {unassignedProducts.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => addProduct(product)}
                  disabled={isSubmitting}
                  className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-orange-50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-neutral-900">
                      {product.name}
                    </p>
                    <p className="text-xs text-neutral-500">
                      SKU: {product.sku ?? product.defaultVariant?.sku ?? "—"}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-orange-100 px-2.5 py-1 text-xs font-semibold text-orange-700">
                    + Add
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between gap-4 border-t border-neutral-200 px-6 py-4">
        <span className="text-xs text-neutral-500">
          {isDirty ? "Unsaved changes" : "All changes saved"}
        </span>
        <button
          onClick={handleSubmit(onSubmit)}
          disabled={isSubmitting}
          className="rounded-lg bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting ? "Saving…" : "Save Product Order"}
        </button>
      </div>
    </div>
  );
}
