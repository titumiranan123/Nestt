"use client";

import AdminDrawer from "@/components/admin/AdminDrawer";
import {
  useCatalogPermissions,
  useDebounce,
  useDeleteData,
  useGetData,
  usePatchData,
  usePostData,
} from "@/features/catalog-groups/hooks";
import { TablePagination } from "@/components/admin/shared/TablePagination";
import {
  catalogImageSrc,
  type CatalogPage,
} from "@/features/catalog-groups/api";
import { getErrorMessage } from "@/lib/api/errors";
import { confirmAdminAction } from "@/lib/admin-swal";
import { apiClient } from "@/lib/api/client";
import { DrawerLoadState } from "@/components/admin/shared/DrawerLoadState";
import { formatDate, formatTime } from "@/components/admin/orders/orderUi";
import ImageUploader from "@/components/admin/shared/ImageUploader";
import {
  FolderTree,
  ImageIcon,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { DragDropContext, Draggable, Droppable, type DropResult } from "@hello-pangea/dnd";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { GripVertical } from "lucide-react";
import { Controller, useForm } from "react-hook-form";

type BundleCategory = {
  id: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  isActive: boolean;
  _count?: { bundles?: number };
  createdAt?: string;
};

type BundleCategoryFormValues = {
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  isActive: boolean;
};

const emptyForm: BundleCategoryFormValues = {
  name: "",
  slug: "",
  description: "",
  imageUrl: "",
  isActive: true,
};

const makeSlug = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export default function BundleCategoryManager() {
  const permissions = useCatalogPermissions();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [status, setStatus] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editing, setEditing] = useState<BundleCategory | null>(null);
  const [loadingEdit, setLoadingEdit] = useState(false);
  const [loadError, setLoadError] = useState("");
  const editRequest = useRef(0);

  const {
    control,
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: {
      errors,
      isSubmitting,
      dirtyFields: { slug: slugTouched },
    },
  } = useForm<BundleCategoryFormValues>({
    defaultValues: emptyForm,
  });

  const imageUrl = watch("imageUrl");
  const nameValue = watch("name");
  const slugIsDirty = Boolean(slugTouched);

  const query = useMemo(() => {
    const params = new URLSearchParams({ limit: "12", page: String(page) });
    if (debouncedSearch.trim())
      params.set("search", debouncedSearch.trim().slice(0, 255));
    if (status) params.set("isActive", status);
    return params.toString();
  }, [debouncedSearch, status, page]);

  const { data, isLoading, error, refetch } = useGetData<
    CatalogPage<BundleCategory>
  >({
    queryKey: ["bundle-categories", query],
    url: `/admin/bundle-categories?${query}`,
  });

  const createMutation = usePostData({
    url: "/admin/bundle-categories",
    invalidateKeys: [["bundle-categories"]],
    successMessage: "Bundle category created successfully",
  });
  const updateMutation = usePatchData({
    url: "/admin/bundle-categories",
    invalidateKeys: [["bundle-categories"]],
    successMessage: "Bundle category updated successfully",
  });
  const deleteMutation = useDeleteData({
    url: "/admin/bundle-categories",
    invalidateKeys: [["bundle-categories"]],
    successMessage: "Bundle category deleted successfully",
    confirmTitle: "Delete bundle category?",
  });
  const toggleMutation = usePatchData({
    url: "/admin/bundle-categories",
    invalidateKeys: [["bundle-categories"]],
    successMessage: "Bundle category status updated",
  });

  const categories = data?.items ?? [];
  const meta = data?.meta;
  useEffect(() => {
    if (meta && page > meta.totalPages) setPage(meta.totalPages);
  }, [meta, page]);

  const openCreate = () => {
    editRequest.current++;
    setLoadingEdit(false);
    setLoadError("");
    setEditing(null);
    reset(emptyForm);
    setIsFormOpen(true);
  };

  const openEdit = async (category: BundleCategory) => {
    const requestId = ++editRequest.current;
    setEditing(category);
    setIsFormOpen(true);
    setLoadError("");
    setLoadingEdit(true);
    try {
      const details = await apiClient<BundleCategory>(`/admin/bundle-categories/${category.id}`);
      if (requestId !== editRequest.current) return;
      setEditing(details);
      reset({
        name: details.name ?? "",
        slug: details.slug ?? "",
        description: details.description ?? "",
        imageUrl: details.imageUrl ?? "",
        isActive: details.isActive,
      });
    } catch (error) {
      if (requestId === editRequest.current) setLoadError(getErrorMessage(error, "Could not load this category."));
    } finally {
      if (requestId === editRequest.current) setLoadingEdit(false);
    }
  };

  const closeForm = () => {
    editRequest.current++;
    setIsFormOpen(false);
    setEditing(null);
    reset(emptyForm);
  };

  // auto-generate slug from name, only while creating (not editing) and
  // only if the user hasn't manually typed a slug yet
  useEffect(() => {
    if (!editing && !slugIsDirty) {
      setValue("slug", makeSlug(nameValue || ""));
    }
  }, [nameValue, editing, slugIsDirty, setValue]);

  const onSubmit = async (values: BundleCategoryFormValues) => {
    if (uploading) return;
    const payload = {
      ...values,
      imageUrl: values.imageUrl || null,
    };

    try {
      if (editing) {
        await updateMutation.mutateAsync({ id: editing.id, data: payload });
      } else {
        await createMutation.mutateAsync(payload);
      }
      closeForm();
    } catch {
      // The shared mutation handler displays the server error.
    }
  };

  const reorder = useMutation({
    mutationFn: ({ id, targetId, position }: { id: string; targetId: string; position: "before" | "after" }) => apiClient(`/admin/bundle-categories/${id}/reorder`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ targetId, position }) }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["bundle-categories"] }),
  });
  const onDragEnd = (result: DropResult) => {
    if (!result.destination || result.source.index === result.destination.index || reorder.isPending) return;
    const target = categories[result.destination.index];
    if (target) reorder.mutate({ id: result.draggableId, targetId: target.id, position: result.destination.index < result.source.index ? "before" : "after" });
  };

  return (
    <div className="">
      <main>
        <div className="admin-toolbar md:grid-cols-[1fr_180px_auto]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              className="admin-input pl-10"
              placeholder="Search bundle category"
            />
          </div>
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            aria-label="Bundle category status"
            className="admin-input"
          >
            <option value="">All status</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
          {permissions.create && (
            <button
              type="button"
              onClick={openCreate}
              className="admin-btn-primary"
            >
              <Plus size={16} /> Add Category
            </button>
          )}
        </div>

        <div className="admin-table-card">
          <div className="border-b admin-subtle-divider px-5 py-4">
            <h2 className="text-lg font-bold text-gray-950">Categories</h2>
            {permissions.update && <p className="mt-1 text-sm font-normal text-gray-500">Drag the handle to change the category order.</p>}
          </div>
          {reorder.error && <p role="alert" className="px-5 py-3 text-sm text-red-700">{getErrorMessage(reorder.error, "Could not update category order.")}</p>}
          <div className="overflow-x-auto">
            <DragDropContext onDragEnd={onDragEnd}>
            <table className="w-full min-w-[850px] table-fixed text-left text-sm">
              <colgroup><col className="w-[8%]"/><col className="w-[29%]"/><col className="w-[11%]"/><col className="w-[12%]"/><col className="w-[16%]"/><col className="w-[11%]"/><col className="w-[13%]"/></colgroup>
              <thead className="border-b border-brand/10 bg-brand-soft/45 text-xs font-medium uppercase tracking-[0.08em] text-gray-600">
                <tr>
                  {["SL", "Category Name", "Bundles", "Image", "Created On", "Status", "Action"].map((heading) => <th key={heading} scope="col" className="px-4 py-3.5">{heading}</th>)}
                </tr>
              </thead>
              <Droppable droppableId="bundle-categories" isDropDisabled={!permissions.update || reorder.isPending}>
              {(drop) => <tbody ref={drop.innerRef} {...drop.droppableProps} className="divide-y divide-gray-100 bg-white">
                {error ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-10 text-center text-sm text-red-700"
                    >
                      <p role="alert">{getErrorMessage(error)}</p>
                      <button
                        className="admin-btn-secondary mt-3"
                        onClick={() => void refetch()}
                      >
                        Try again
                      </button>
                    </td>
                  </tr>
                ) : isLoading ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-16 text-center text-gray-500"
                    >
                      Loading bundle categories...
                    </td>
                  </tr>
                ) : categories.length ? (
                  categories.map((category, index) => (
                    <Draggable key={category.id} draggableId={category.id} index={index} isDragDisabled={!permissions.update || reorder.isPending}>
                    {(drag) => <tr ref={drag.innerRef} {...drag.draggableProps} className="divide-x divide-gray-100 bg-white transition-colors hover:bg-orange-50/50">
                      <td className="px-4 py-4 text-sm text-gray-700"><div className="flex items-center gap-1">{permissions.update && <span {...drag.dragHandleProps} aria-label={`Move ${category.name}`} className="cursor-grab rounded text-gray-400 hover:text-secondary focus-visible:outline-2 focus-visible:outline-secondary"><GripVertical size={16} /></span>}{(page - 1) * (meta?.limit ?? 12) + index + 1}</div></td>
                      <td className="px-5 py-4">
                          <p className="text-sm font-medium text-gray-900">{category.name}</p>
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-700">
                        {category._count?.bundles ?? 0}
                      </td>
                      <td className="px-4 py-4">
                          <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-lg bg-[#fff8f7] text-accent">
                            {category.imageUrl ? (
                              <Image
                                src={catalogImageSrc(category.imageUrl)}
                                alt={category.name}
                                width={44}
                                height={44}
                                className="h-full w-full object-cover"
                                unoptimized
                              />
                            ) : (
                              <FolderTree size={18} />
                            )}
                          </div>
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-600">{category.createdAt ? <><span className="block">{formatDate(category.createdAt)}</span><span className="mt-1 block text-xs text-gray-500">{formatTime(category.createdAt)}</span></> : "—"}</td>
                      <td className="px-5 py-4">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={category.isActive}
                          aria-label={`Publish ${category.name}`}
                          title={category.isActive ? "Published" : "Hidden"}
                          disabled={
                            !permissions.update ||
                            toggleMutation.isPending ||
                            deleteMutation.isPending
                          }
                          onClick={async () => {
                            if (await confirmAdminAction(`${category.isActive ? "Unpublish" : "Publish"} ${category.name}?`, "This updates the category visibility in the storefront.")) {
                              toggleMutation.mutate({ id: `${category.id}/toggle`, data: {} });
                            }
                          }}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary disabled:cursor-not-allowed disabled:opacity-50 ${category.isActive ? "bg-secondary" : "bg-gray-300"}`}
                        >
                          <span className={`size-5 rounded-full bg-white shadow-sm transition-transform ${category.isActive ? "translate-x-[22px]" : "translate-x-0.5"}`} />
                        </button>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1">
                          {permissions.update && (
                            <button
                              type="button"
                              aria-label={`Edit ${category.name}`}
                              onClick={() => openEdit(category)}
                              title="Edit"
                              className="grid size-8 place-items-center rounded-md text-brand hover:bg-brand-soft"
                            >
                              <Pencil size={15} />
                            </button>
                          )}
                          {permissions.remove && (
                            <button
                              type="button"
                              aria-label={`Delete ${category.name}`}
                              disabled={
                                deleteMutation.isPending ||
                                toggleMutation.isPending
                              }
                              onClick={() =>
                                deleteMutation.mutate({
                                  id: category.id,
                                  name: category.name,
                                })
                              }
                              title="Delete"
                              className="grid size-8 place-items-center rounded-md text-accent hover:bg-orange-50"
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>}
                    </Draggable>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-16 text-center text-gray-500"
                    >
                      No bundle categories found.
                    </td>
                  </tr>
                )}
              {drop.placeholder}
              </tbody>}
              </Droppable>
            </table>
            </DragDropContext>
          </div>
          {meta && (
            <TablePagination
              total={meta.total}
              page={page}
              pageSize={meta.limit}
              pageCount={meta.totalPages}
              itemLabel="categories"
              onPage={setPage}
            />
          )}
        </div>
      </main>

      <AdminDrawer
        open={isFormOpen}
        onClose={() => {
          if (!isSubmitting && !uploading) closeForm();
        }}
        title={editing ? "Update Category" : "Create Category"}
        description="Set the category name, image and visibility."
        widthClassName="max-w-[520px]"
        className="brand-drawer category-drawer"
      >
        {loadingEdit || loadError ? <DrawerLoadState label="Loading category details" error={loadError} onRetry={() => { if (editing) void openEdit(editing); }} /> : <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex min-h-full flex-col"
        >
          <div className="flex-1 space-y-4 px-6 py-5">
            <div>
              <Controller
                name="imageUrl"
                control={control}
                render={({ field: { onChange, value } }) => (
                  <ImageUploader
                    value={value || ""}
                    onChange={onChange}
                    title="Category Image"
                    onPendingChange={setUploading}
                    showUrl={false}
                  />
                )}
              />
            </div>

            <label className="block">
              <span className="admin-label">Name</span>
              <input
                {...register("name", { required: "Name is required" })}
                className="admin-input"
                placeholder="Living room bundles"
              />
              {errors.name && (
                <span className="mt-1 block text-xs text-red-500">
                  {errors.name.message}
                </span>
              )}
            </label>

            <label className="block">
              <span className="admin-label">Slug</span>
              <input
                {...register("slug", {
                  required: "Slug is required",
                  onChange: (event) =>
                    setValue("slug", makeSlug(event.target.value)),
                })}
                className="admin-input"
                placeholder="living-room-bundles"
              />
              {errors.slug && (
                <span className="mt-1 block text-xs text-red-500">
                  {errors.slug.message}
                </span>
              )}
            </label>

            <label className="block">
              <span className="admin-label">Description</span>
              <textarea
                {...register("description")}
                className="admin-textarea min-h-24"
                placeholder="Short storefront description"
              />
            </label>

            <div>
              <label className="block">
                <span className="admin-label">Status</span>
                <Controller
                  name="isActive"
                  control={control}
                  render={({ field: { onChange, value } }) => (
                    <select
                      value={String(value)}
                      onChange={(event) =>
                        onChange(event.target.value === "true")
                      }
                      className="admin-input"
                    >
                      <option value="true">Active</option>
                      <option value="false">Inactive</option>
                    </select>
                  )}
                />
              </label>
            </div>
          </div>

          <div className="sticky bottom-0 z-10 grid grid-cols-2 gap-3 border-t border-(--line) bg-white/95 px-6 py-4 backdrop-blur">
            <button
              type="button"
              onClick={closeForm}
              disabled={isSubmitting || uploading}
              className="admin-btn-secondary"
            >
              Cancel
            </button>
            <button
              disabled={
                isSubmitting ||
                uploading ||
                createMutation.isPending ||
                updateMutation.isPending
              }
              className="admin-btn-primary"
            >
              {editing ? "Update Category" : "Save Category"}
            </button>
          </div>
        </form>}
      </AdminDrawer>
    </div>
  );
}
