"use client";

import { type CSSProperties, useEffect, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import {
  DragDropContext,
  Droppable,
  Draggable,
  type DropResult,
} from "@hello-pangea/dnd";
import { toastError, toastSuccess } from "@/lib/alert";
import { getErrorMessage } from "@/lib/api/errors";
import { GripVertical, SearchIcon, X } from "lucide-react";
import { useDebounce, useGetData } from "@/features/catalog-groups/hooks";
import {
  catalogRequest,
  type CatalogPage,
} from "@/features/catalog-groups/api";
import { CatalogLoadState } from "@/components/admin/catalog-groups/CatalogListControls";
import { useQueryClient } from "@tanstack/react-query";

interface Bundle {
  id: string;
  name: string;
  sku?: string;
  slug?: string;
  bundlePrice?: number | string;
  originalPrice?: number | string;
  bundleCategory?: { id?: string; name?: string; slug?: string };
  media?: Array<{ url?: string; alt?: string }>;
}

interface AssignedBundle {
  bundleId: string;
  sortOrder: number;
  bundle: Bundle;
}

interface FormValues {
  assignedBundles: AssignedBundle[];
}

interface CollectionBundleFormProps {
  collectionId: string;
  onSuccess?: () => void;
}

const money = (value?: number | string) =>
  `Tk ${Number(value ?? 0).toLocaleString("en-BD", {
    maximumFractionDigits: 0,
  })}`;

export default function CollectionBundleForm({
  collectionId,
  onSuccess,
}: CollectionBundleFormProps) {
  const queryClient = useQueryClient();
  const assignmentKey = ["collection-bundles", collectionId] as const;
  const assignmentUrl = `/admin/collections/${collectionId}/bundles`;
  const [searchTerm, setSearchTerm] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const debouncedSearch = useDebounce(searchTerm, 400);

  const { control, handleSubmit, reset, formState } = useForm<FormValues>({
    defaultValues: { assignedBundles: [] },
  });

  const { fields, append, remove, move } = useFieldArray({
    control,
    name: "assignedBundles",
  });

  const assigned = useGetData<{ items: AssignedBundle[] }>({
    queryKey: assignmentKey,
    url: assignmentUrl,
  });
  const assignedData = assigned.data;
  const isDirty = formState.isDirty;

  useEffect(() => {
    if (assignedData && !isDirty)
      reset({ assignedBundles: assignedData.items });
  }, [assignedData, isDirty, reset]);

  const bundleQueryParams = new URLSearchParams({ limit: "100" });
  if (debouncedSearch)
    bundleQueryParams.set("search", debouncedSearch.trim().slice(0, 255));
  bundleQueryParams.set("isActive", "true");
  bundleQueryParams.set("isPublished", "true");

  const {
    data: allBundlesRaw,
    isLoading: loadingBundles,
    error: lookupError,
  } = useGetData<CatalogPage<Bundle>>({
    queryKey: ["bundles", bundleQueryParams.toString()],
    url: `/admin/bundles?${bundleQueryParams.toString()}`,
  });

  const bundles: Bundle[] = allBundlesRaw?.items ?? [];
  const assignedIds = new Set(fields.map((item) => item.bundleId));
  const availableBundles = bundles.filter(
    (bundle) => !assignedIds.has(bundle.id),
  );

  const addBundle = (bundle: Bundle) => {
    append({
      bundleId: bundle.id,
      sortOrder: fields.length,
      bundle,
    });
    setSearchTerm("");
  };

  const onDragEnd = (result: DropResult) => {
    if (result.destination && !isSubmitting)
      move(result.source.index, result.destination.index);
  };

  const onSubmit = async (data: FormValues) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const payload = data.assignedBundles.map((item, sortOrder) => ({
        bundleId: item.bundleId,
        sortOrder,
      }));
      const saved = await catalogRequest<{ items: AssignedBundle[] }>(
        "POST",
        assignmentUrl,
        { bundles: payload },
      );
      queryClient.setQueryData(assignmentKey, saved);
      reset({ assignedBundles: saved.items });
      void queryClient.invalidateQueries({ queryKey: ["collections"] });
      void toastSuccess("Bundles updated successfully");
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
    return <div className="p-8 text-center text-gray-500">Loading...</div>;
  }

  return (
    <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
      <div className="border-b border-gray-200 px-6 py-4">
        <h2 className="text-lg font-semibold text-gray-900">
          Bundles in this Collection
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          Attach related bundles so the collection detail page can show them.
        </p>
      </div>

      <DragDropContext onDragEnd={onDragEnd}>
        <Droppable droppableId="bundles">
          {(provided) => (
            <div
              ref={provided.innerRef}
              {...provided.droppableProps}
              className="divide-y divide-gray-200"
            >
              {fields.length === 0 ? (
                <div className="p-8 text-center text-gray-500">
                  No bundles added yet.
                </div>
              ) : (
                fields.map((field, index) => (
                  <Draggable
                    key={field.id}
                    draggableId={field.id}
                    index={index}
                  >
                    {(provided) => {
                      const { style, ...draggableProps } =
                        provided.draggableProps;

                      return (
                        <div
                          ref={provided.innerRef}
                          {...draggableProps}
                          style={style as CSSProperties | undefined}
                          className="flex items-center justify-between gap-4 bg-white p-4 hover:bg-gray-50"
                        >
                          <div className="flex flex-1 items-center gap-3">
                            <div
                              {...provided.dragHandleProps}
                              aria-label="Reorder bundle"
                              className="select-none cursor-grab text-gray-400 hover:text-gray-600"
                            >
                              <GripVertical aria-hidden="true" size={16} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="font-medium text-gray-900">
                                {field.bundle?.name ??
                                  `Bundle ID: ${field.bundleId}`}
                              </p>
                              <p className="text-sm text-gray-500">
                                {field.bundle?.bundleCategory?.name ??
                                  "No category"}{" "}
                                • {field.bundle?.sku ?? "-"} •{" "}
                                {money(field.bundle?.bundlePrice)}
                              </p>
                            </div>
                            <div className="text-sm text-gray-600">
                              Order: {index}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => remove(index)}
                            disabled={isSubmitting}
                            aria-label="Remove bundle"
                            className="p-1 text-gray-400 hover:text-red-600"
                          >
                            <X className="h-5 w-5" />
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

      <div className="border-t border-gray-200 bg-gray-50 p-6">
        <div className="mb-4 grid gap-4 sm:grid-cols-[1fr_auto]">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Search Bundles
            </label>
            <div className="relative">
              <input
                type="text"
                placeholder="Search by bundle name or SKU..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 pr-10 focus:border-transparent focus:ring-2 focus:ring-accent"
              />
              <SearchIcon className="absolute right-3 top-3 h-5 w-5 text-gray-400" />
            </div>
          </div>
        </div>

        <div className="max-h-72 overflow-y-auto rounded-lg border border-gray-200 bg-white">
          {lookupError ? (
            <p role="alert" className="p-4 text-sm text-red-600">
              {getErrorMessage(lookupError)}
            </p>
          ) : loadingBundles ? (
            <p role="status" className="p-4 text-sm text-gray-500">
              Loading…
            </p>
          ) : availableBundles.length === 0 ? (
            <div className="p-4 text-sm text-gray-500">No bundles found</div>
          ) : (
            availableBundles.map((bundle) => (
              <button
                key={bundle.id}
                type="button"
                onClick={() => addBundle(bundle)}
                disabled={isSubmitting}
                className="flex w-full items-center justify-between gap-4 border-b border-gray-100 px-4 py-3 text-left hover:bg-gray-50 last:border-b-0"
              >
                <div className="min-w-0">
                  <p className="font-medium text-gray-900">{bundle.name}</p>
                  <p className="text-xs text-gray-500">
                    {bundle.bundleCategory?.name ?? "No category"} •{" "}
                    {bundle.sku ?? "-"} • {money(bundle.bundlePrice)}
                  </p>
                </div>
                <span className="rounded-full bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
                  Add
                </span>
              </button>
            ))
          )}
        </div>

        <div className="mt-4 flex items-center justify-end gap-3">
          <p className="text-xs text-gray-500">
            {isDirty ? "Unsaved changes" : "All changes saved"}
          </p>
          <button
            type="button"
            onClick={handleSubmit(onSubmit)}
            disabled={isSubmitting}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-5 py-2.5 font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "Saving..." : "Save Bundles"}
          </button>
        </div>
      </div>
    </div>
  );
}
