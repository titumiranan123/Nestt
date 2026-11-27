"use client";

import { type CSSProperties, useEffect, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import {
  DragDropContext,
  Droppable,
  Draggable,
  type DropResult,
} from "@hello-pangea/dnd";
import Image from "next/image";
import { toastError, toastSuccess } from "@/lib/alert";
import { getErrorMessage } from "@/lib/api/errors";
import { Boxes, GripVertical, SearchIcon, X } from "lucide-react";
import { useDebounce, useGetData } from "@/features/catalog-groups/hooks";
import {
  catalogRequest,
  catalogImageSrc,
  type CatalogPage,
} from "@/features/catalog-groups/api";
import { CatalogLoadState } from "@/components/admin/catalog-groups/CatalogListControls";
import { useQueryClient } from "@tanstack/react-query";

interface BundleCategory {
  id: string;
  name: string;
  slug?: string;
  description?: string;
  imageUrl?: string;
  sortOrder?: number;
  bundleCount?: number;
}

interface AssignedBundleCategory {
  bundleCategoryId: string;
  sortOrder: number;
  bundleCategory: BundleCategory;
}

interface FormValues {
  assignedBundleCategories: AssignedBundleCategory[];
}

interface CollectionBundleCategoryFormProps {
  collectionId: string;
  onSuccess?: () => void;
}

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

export default function CollectionBundleCategoryForm({
  collectionId,
  onSuccess,
}: CollectionBundleCategoryFormProps) {
  const queryClient = useQueryClient();
  const assignmentKey = ["collection-bundle-categories", collectionId] as const;
  const assignmentUrl = `/admin/collections/${collectionId}/bundle-categories`;
  const [searchTerm, setSearchTerm] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const debouncedSearch = useDebounce(searchTerm, 400);

  const { control, handleSubmit, reset, formState } = useForm<FormValues>({
    defaultValues: { assignedBundleCategories: [] },
  });

  const { fields, append, remove, move } = useFieldArray({
    control,
    name: "assignedBundleCategories",
  });

  const assigned = useGetData<{ items: AssignedBundleCategory[] }>({
    queryKey: assignmentKey,
    url: assignmentUrl,
  });
  const assignedData = assigned.data;
  const isDirty = formState.isDirty;

  useEffect(() => {
    if (assignedData && !isDirty)
      reset({ assignedBundleCategories: assignedData.items });
  }, [assignedData, isDirty, reset]);

  const categoryQueryParams = new URLSearchParams({ limit: "100" });
  if (debouncedSearch)
    categoryQueryParams.set("search", debouncedSearch.trim().slice(0, 255));
  categoryQueryParams.set("isActive", "true");

  const {
    data: allCategoriesRaw,
    isLoading: loadingCategories,
    error: lookupError,
  } = useGetData<CatalogPage<BundleCategory>>({
    queryKey: ["bundle-categories", categoryQueryParams.toString()],
    url: `/admin/bundle-categories?${categoryQueryParams.toString()}`,
  });

  const categories: BundleCategory[] = allCategoriesRaw?.items ?? [];
  const assignedIds = new Set(fields.map((item) => item.bundleCategoryId));
  const availableCategories = categories.filter(
    (category) => !assignedIds.has(category.id),
  );

  const addCategory = (bundleCategory: BundleCategory) => {
    append({
      bundleCategoryId: bundleCategory.id,
      sortOrder: fields.length,
      bundleCategory,
    });
  };

  const onDragEnd = (result: DropResult) => {
    if (result.destination && !isSubmitting)
      move(result.source.index, result.destination.index);
  };

  const onSubmit = async (data: FormValues) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const payload = data.assignedBundleCategories.map((item, sortOrder) => ({
        bundleCategoryId: item.bundleCategoryId,
        sortOrder,
      }));
      const saved = await catalogRequest<{ items: AssignedBundleCategory[] }>(
        "POST",
        assignmentUrl,
        { bundleCategories: payload },
      );
      queryClient.setQueryData(assignmentKey, saved);
      reset({ assignedBundleCategories: saved.items });
      void queryClient.invalidateQueries({ queryKey: ["collections"] });
      void toastSuccess("Bundle categories updated successfully");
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

  if (assigned.isPending) {
    return (
      <div className="rounded-sm border border-neutral-200 bg-white p-10 text-center text-sm text-neutral-500">
        Loading bundle categories…
      </div>
    );
  }

  return (
    <div className="overflow-hidden border border-neutral-200 bg-white shadow-none">
      <div className="flex items-center justify-between gap-4 border-b border-neutral-200 px-6 py-4">
        <div>
          <h2 className="text-base font-semibold text-neutral-900">
            Bundle categories in this collection
          </h2>
          <p className="mt-0.5 text-sm text-neutral-500">
            Shown on the collection detail page. Drag to reorder.
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
          {fields.length} categor{fields.length === 1 ? "y" : "ies"}
        </span>
      </div>

      <DragDropContext onDragEnd={onDragEnd}>
        <Droppable droppableId="bundle-categories">
          {(provided) => (
            <div
              ref={provided.innerRef}
              {...provided.droppableProps}
              className="divide-y divide-neutral-100"
            >
              {fields.length === 0 ? (
                <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
                  <Boxes className="h-8 w-8 text-neutral-300" />
                  <p className="text-sm font-semibold text-neutral-700">
                    No bundle categories yet
                  </p>
                  <p className="text-xs text-neutral-500">
                    Search below to attach one.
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

                          {field.bundleCategory?.imageUrl ? (
                            <Image
                              src={catalogImageSrc(
                                field.bundleCategory.imageUrl,
                              )}
                              alt={
                                field.bundleCategory?.name ??
                                "Bundle category image"
                              }
                              width={40}
                              height={40}
                              className="h-10 w-10 shrink-0 rounded-lg object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-xs font-semibold text-neutral-400">
                              {initials(field.bundleCategory?.name ?? "?")}
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-neutral-900">
                              {field.bundleCategory?.name ??
                                `Bundle category ID: ${field.bundleCategoryId}`}
                            </p>
                            <p className="truncate text-xs text-neutral-500">
                              {field.bundleCategory?.slug ?? "—"} ·{" "}
                              {field.bundleCategory?.description ??
                                "No description"}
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

      <div className="border-t border-neutral-200 bg-neutral-50 p-6">
        <div className="relative mb-4">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            placeholder="Search by category name…"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            className="w-full rounded-lg border border-neutral-300 bg-white py-2.5 pl-9 pr-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-100"
          />
        </div>

        <div className="max-h-72 overflow-y-auto rounded-lg border border-neutral-200 bg-white [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-neutral-300 [&::-webkit-scrollbar-track]:bg-transparent">
          {lookupError ? (
            <p role="alert" className="p-4 text-sm text-red-600">
              {getErrorMessage(lookupError)}
            </p>
          ) : loadingCategories ? (
            <p role="status" className="p-4 text-sm text-gray-500">
              Loading…
            </p>
          ) : availableCategories.length === 0 ? (
            <div className="p-4 text-sm text-neutral-500">
              No bundle categories found
            </div>
          ) : (
            <div className="divide-y divide-neutral-100">
              {availableCategories.map((bundleCategory) => (
                <button
                  key={bundleCategory.id}
                  type="button"
                  onClick={() => addCategory(bundleCategory)}
                  disabled={isSubmitting}
                  className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-orange-50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-neutral-900">
                      {bundleCategory.name}
                    </p>
                    <p className="truncate text-xs text-neutral-500">
                      {bundleCategory.slug ?? "—"} ·{" "}
                      {bundleCategory.description ?? "No description"}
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

      <div className="flex items-center justify-between gap-4 border-t border-neutral-200 px-6 py-4">
        <span className="text-xs text-neutral-500">
          {isDirty ? "Unsaved changes" : "All changes saved"}
        </span>
        <button
          type="button"
          onClick={handleSubmit(onSubmit)}
          disabled={isSubmitting}
          className="rounded-lg bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting ? "Saving…" : "Save Bundle Categories"}
        </button>
      </div>
    </div>
  );
}
