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
import ImageUploader from "@/components/admin/catalog-groups/ImageUploader";
import {
  FolderTree,
  ImageIcon,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";

type BundleCategory = {
  id: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  sortOrder: number;
  isActive: boolean;
  _count?: { bundles?: number };
};

type BundleCategoryFormValues = {
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  sortOrder: number;
  isActive: boolean;
};

const emptyForm: BundleCategoryFormValues = {
  name: "",
  slug: "",
  description: "",
  imageUrl: "",
  sortOrder: 0,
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
  const [page, setPage] = useState(1);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [status, setStatus] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editing, setEditing] = useState<BundleCategory | null>(null);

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
    setEditing(null);
    reset(emptyForm);
    setIsFormOpen(true);
  };

  const openEdit = (category: BundleCategory) => {
    setEditing(category);
    reset({
      name: category.name ?? "",
      slug: category.slug ?? "",
      description: category.description ?? "",
      imageUrl: category.imageUrl ?? "",
      sortOrder: category.sortOrder ?? 0,
      isActive: category.isActive,
    });
    setIsFormOpen(true);
  };

  const closeForm = () => {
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
      sortOrder: Number(values.sortOrder),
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
          </div>
          <div className="overflow-x-auto">
            <table className="admin-table min-w-205">
              <thead className="admin-table-head">
                <tr>
                  <th className="px-5 py-4">Category</th>
                  <th className="px-5 py-4">Slug</th>
                  <th className="px-5 py-4">Bundles</th>
                  <th className="px-5 py-4">Sort</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {error ? (
                  <tr>
                    <td
                      colSpan={6}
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
                      colSpan={6}
                      className="px-5 py-16 text-center text-gray-500"
                    >
                      Loading bundle categories...
                    </td>
                  </tr>
                ) : categories.length ? (
                  categories.map((category) => (
                    <tr key={category.id}>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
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
                          <p className="font-semibold text-gray-950">
                            {category.name}
                          </p>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-sm text-gray-500">
                        {category.slug}
                      </td>
                      <td className="px-5 py-4">
                        {category._count?.bundles ?? 0}
                      </td>
                      <td className="px-5 py-4">{category.sortOrder}</td>
                      <td className="px-5 py-4">
                        <button
                          type="button"
                          disabled={
                            !permissions.update ||
                            toggleMutation.isPending ||
                            deleteMutation.isPending
                          }
                          onClick={() =>
                            toggleMutation.mutate({
                              id: `${category.id}/toggle`,
                              data: {},
                            })
                          }
                          className={`admin-badge ${category.isActive ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-600"}`}
                        >
                          {category.isActive ? "Active" : "Inactive"}
                        </button>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          {permissions.update && (
                            <button
                              type="button"
                              aria-label={`Edit ${category.name}`}
                              onClick={() => openEdit(category)}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-600 hover:bg-[#fff8f7] hover:text-accent"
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
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-100 text-red-500 hover:bg-red-50"
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-16 text-center text-gray-500"
                    >
                      No bundle categories found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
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
      >
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex min-h-full flex-col"
        >
          <div className="flex-1 space-y-4 px-6 py-5">
            <label className="block">
              <Controller
                name="imageUrl"
                control={control}
                render={({ field: { onChange, value } }) => (
                  <ImageUploader
                    value={value || ""}
                    onChange={onChange}
                    title="Category Image"
                    onPendingChange={setUploading}
                    className="w-40 h-40"
                    previewClassName="w-40 h-40 object-contain"
                  />
                )}
              />
            </label>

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

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="admin-label">Sort order</span>
                <input
                  type="number"
                  {...register("sortOrder", { valueAsNumber: true })}
                  className="admin-input"
                />
              </label>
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
        </form>
      </AdminDrawer>
    </div>
  );
}
