"use client";

import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ImageIcon,
  Loader2,
  Minus,
  Pencil,
  Plus,
} from "lucide-react";
import ImageUploader from "@/components/admin/catalog-groups/ImageUploader";
import { generateSlug } from "@/features/catalog-groups/slug";
import { usePatchData, usePostData } from "@/features/catalog-groups/hooks";

interface CollectionFormData {
  title: string;
  slug: string;
  description?: string | null;
  thumbnail?: string | null;
  isActive: boolean;
  sortOrder: number;
}

interface Collection {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  thumbnail?: string | null;
  isActive: boolean;
  sortOrder: number;
}

interface CollectionFormProps {
  initialData?: Collection;
  redirectTo?: string | null;
  /**
   * When provided, called with the collection id right after a successful
   * create or update instead of the default router navigation. Used when
   * this form is embedded inside a tabbed flow (e.g. Collection info →
   * Products & categories) so saving just advances the flow instead of
   * leaving the page.
   */
  onSaved?: (collection: Collection) => void;
}

const DESCRIPTION_MAX_LENGTH = 220;

export default function CollectionForm({
  initialData,
  redirectTo,
  onSaved,
}: CollectionFormProps) {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const [slugEditable, setSlugEditable] = useState(false);
  const [showSlugWarning, setShowSlugWarning] = useState(false);

  const createMutation = usePostData<CollectionFormData, Collection>({
    url: "/admin/collections",
    invalidateKeys: [["collections"]],
    successMessage: "Collection created successfully",
    onSuccess: (created) => {
      reset(created);
      if (onSaved) {
        onSaved(created);
      } else {
        router.push(`/admin/collections/edit/${created.id}`);
      }
    },
  });

  const updateMutation = usePatchData<CollectionFormData, Collection>({
    url: "/admin/collections",
    invalidateKeys: [["collections"]],
    successMessage: "Collection updated successfully",
    onSuccess: (updated) => {
      if (onSaved) {
        onSaved(updated);
        return;
      }
      if (redirectTo !== null) router.push(redirectTo ?? "/admin/collections");
      router.refresh();
    },
  });

  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isDirty },
    reset,
  } = useForm<CollectionFormData>({
    defaultValues: {
      title: "",
      slug: "",
      description: null,
      thumbnail: null,
      isActive: true,
      sortOrder: 0,
      ...(initialData ?? {}),
    },
    mode: "onTouched",
    reValidateMode: "onChange",
  });

  const titleValue = watch("title");
  const slugValue = watch("slug");
  const descriptionValue = watch("description");
  const isActiveValue = watch("isActive");
  const sortOrderValue = watch("sortOrder");
  const originalSlug = initialData?.slug;
  const isEditMode = Boolean(initialData?.id);
  const isSubmitting =
    createMutation.isPending || updateMutation.isPending || uploading;

  useEffect(() => {
    if (!initialData?.id) return;

    reset({
      title: initialData.title ?? "",
      slug: initialData.slug ?? "",
      description: initialData.description ?? null,
      thumbnail: initialData.thumbnail ?? null,
      isActive: initialData.isActive ?? true,
      sortOrder: initialData.sortOrder ?? 0,
    });
    setSlugTouched(false);
    setSlugEditable(false);
    setShowSlugWarning(false);
  }, [initialData, reset]);

  useEffect(() => {
    if (!initialData?.slug && !slugTouched && titleValue?.trim()) {
      const autoSlug = generateSlug(titleValue);
      setValue("slug", autoSlug, { shouldDirty: true, shouldTouch: false });
    }
  }, [initialData, slugTouched, setValue, titleValue]);

  useEffect(() => {
    if (
      initialData?.id &&
      slugValue &&
      originalSlug &&
      slugValue !== originalSlug
    ) {
      setShowSlugWarning(true);
    } else {
      setShowSlugWarning(false);
    }
  }, [initialData, originalSlug, slugValue]);

  const onSubmit = (data: CollectionFormData) => {
    if (isSubmitting) return;
    const submitData = {
      title: data.title,
      slug: data.slug,
      description: data.description || null,
      thumbnail: data.thumbnail || null,
      isActive: data.isActive,
      sortOrder: data.sortOrder,
    };

    if (isEditMode && initialData?.id) {
      updateMutation.mutate({ id: initialData.id, data: submitData });
      return;
    }

    createMutation.mutate(submitData);
  };

  const adjustSortOrder = (delta: number) => {
    const next = Math.max(0, (sortOrderValue ?? 0) + delta);
    setValue("sortOrder", next, { shouldDirty: true });
  };

  return (
    <div className="w-full">
      <div className="w-full">
        {/* Header */}
        <div className="mb-6">
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-orange-600">
            {isEditMode ? "Editing collection" : "New collection"}
          </p>
          <h1 className="text-2xl font-bold text-neutral-900">
            {isEditMode
              ? initialData?.title || "Edit Collection"
              : "Create New Collection"}
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            Fill in the details below — everything is on one page, nothing is
            hidden behind extra steps.
          </p>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="grid grid-cols-1 gap-6 xl:grid-cols-3"
        >
          {/* Basic information */}
          <section className="rounded-sm border border-neutral-200 bg-white p-6 shadow-none xl:col-span-2">
            <h2 className="text-base font-semibold text-neutral-900">
              Basic information
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              The title and slug become the collection&apos;s public identifier.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <Label required>Title</Label>
                <input
                  type="text"
                  {...register("title", {
                    required: "Title is required",
                    maxLength: { value: 255, message: "Max 255 characters" },
                  })}
                  required
                  placeholder="e.g. Summer Sale 2025"
                  className={`w-full rounded-sm border px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-orange-100 ${
                    errors.title
                      ? "border-red-400 focus:border-red-400"
                      : "border-neutral-300 focus:border-orange-500"
                  }`}
                />
                {errors.title && (
                  <p className="mt-1.5 text-sm text-red-600">
                    {errors.title.message}
                  </p>
                )}
              </div>

              <div>
                <Label required>Slug</Label>
                <div
                  className={`flex items-center overflow-hidden rounded-sm border bg-white focus-within:ring-2 focus-within:ring-orange-100 ${
                    errors.slug
                      ? "border-red-400"
                      : "border-neutral-300 focus-within:border-orange-500"
                  }`}
                >
                  <span className="shrink-0 border-r border-neutral-200 bg-neutral-50 px-3 py-2.5 text-sm text-neutral-400">
                    /collections/
                  </span>
                  <input
                    type="text"
                    disabled={!slugEditable}
                    {...register("slug", {
                      required: "Slug is required",
                      pattern: {
                        value: /^[a-z0-9-]+$/,
                        message: "Only lowercase letters, numbers, and hyphens",
                      },
                      onChange: () => setSlugTouched(true),
                    })}
                    required
                    placeholder="auto-generated"
                    className="w-full px-3 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none disabled:bg-neutral-50 disabled:text-neutral-500"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setSlugEditable((v) => !v);
                      setSlugTouched(true);
                    }}
                    className="shrink-0 px-3 py-2.5 text-neutral-400 hover:text-orange-600"
                    title="Edit slug manually"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                </div>

                {errors.slug ? (
                  <p className="mt-1.5 text-sm text-red-600">
                    {errors.slug.message}
                  </p>
                ) : (
                  <p className="mt-1.5 text-xs text-neutral-500">
                    Auto-follows the title. Tap the pencil to edit it manually.
                  </p>
                )}

                {showSlugWarning && (
                  <div className="mt-2 flex items-start gap-2 rounded-sm border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>
                      Changing the slug changes the live URL — existing links
                      will break.
                    </span>
                  </div>
                )}
              </div>

              <div className="sm:col-span-2">
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="block text-sm font-medium text-neutral-700">
                    Description
                  </label>
                  <span className="text-xs text-neutral-400">
                    {(descriptionValue ?? "").length}/{DESCRIPTION_MAX_LENGTH}
                  </span>
                </div>
                <textarea
                  rows={4}
                  maxLength={DESCRIPTION_MAX_LENGTH}
                  {...register("description")}
                  placeholder="Describe the collection (optional)"
                  className="w-full resize-y rounded-sm border border-neutral-300 px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-100"
                />
                <p className="mt-1.5 text-xs text-neutral-500">
                  Shown on collection cards and detail pages.
                </p>
              </div>
            </div>
          </section>

          {/* Media & visibility */}
          <section className="h-fit rounded-sm border border-neutral-200 bg-white p-6 shadow-none xl:col-span-1">
            <h2 className="text-base font-semibold text-neutral-900">
              Media &amp; visibility
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              This is what shoppers see first.
            </p>

            <div className="mt-5 space-y-5">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                  Thumbnail
                </label>
                <Controller
                  name="thumbnail"
                  control={control}
                  render={({ field: { onChange, value } }) => (
                    <ImageUploader
                      value={value || ""}
                      onChange={onChange}
                      title="Collection Thumbnail"
                      onPendingChange={setUploading}
                      className="aspect-[2/1] w-full max-w-[420px] rounded-sm border border-neutral-300"
                      previewClassName="aspect-[2/1] w-full max-w-[420px] rounded-sm"
                      imageFit="cover"
                    />
                  )}
                />
                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-neutral-500">
                  <ImageIcon className="h-3.5 w-3.5 shrink-0" />
                  Recommended 800×400px · JPG or PNG · max 5MB
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4 rounded-sm border border-neutral-200 p-4">
                  <div>
                    <p className="text-sm font-semibold text-neutral-900">
                      {isActiveValue
                        ? "Visible on storefront"
                        : "Hidden from storefront"}
                    </p>
                    <p className="mt-0.5 text-xs text-neutral-500">
                      Inactive collections are hidden from all storefront pages.
                    </p>
                  </div>
                  <label className="relative inline-flex shrink-0 cursor-pointer items-center">
                    <input
                      type="checkbox"
                      {...register("isActive")}
                      className="peer sr-only"
                    />
                    <div className="h-6 w-11 rounded-full bg-neutral-200 transition-colors peer-checked:bg-emerald-500" />
                    <div className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white transition-transform peer-checked:translate-x-5" />
                  </label>
                </div>

                <div className="rounded-sm border border-neutral-200 p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-neutral-900">
                        Sort position
                      </p>
                      <p className="mt-0.5 text-xs text-neutral-500">
                        Lower numbers appear first in collection lists.
                      </p>
                    </div>
                    <div className="flex items-center overflow-hidden rounded-sm border border-neutral-300">
                      <button
                        type="button"
                        onClick={() => adjustSortOrder(-1)}
                        className="flex h-9 w-9 items-center justify-center text-neutral-500 hover:bg-orange-50 hover:text-orange-600"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <input
                        type="number"
                        min={0}
                        step={1}
                        inputMode="numeric"
                        {...register("sortOrder", {
                          valueAsNumber: true,
                          min: { value: 0, message: "Must be 0 or greater" },
                        })}
                        className="h-9 w-14 border-x border-neutral-300 text-center text-sm text-neutral-900 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => adjustSortOrder(1)}
                        className="flex h-9 w-9 items-center justify-center text-neutral-500 hover:bg-orange-50 hover:text-orange-600"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  {errors.sortOrder && (
                    <p className="mt-2 text-sm text-red-600">
                      {errors.sortOrder.message}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </section>
        </form>
      </div>

      {/* Sticky save bar — sticky (not fixed) so it stays within this content
          area instead of overlapping a dashboard sidebar */}
      <div className="sticky bottom-0 z-40 mt-6 border-t border-neutral-200 bg-white/95 backdrop-blur">
        <div className="flex items-center justify-between gap-4 py-3.5">
          <div className="flex items-center gap-2 text-xs text-neutral-500">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isDirty ? "bg-orange-500" : "invisible"
              }`}
            />
            {isDirty ? "Unsaved changes" : "All changes saved"}
          </div>
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => router.push("/admin/collections")}
              className="rounded-sm border border-neutral-300 px-4 py-2.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit(onSubmit)}
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-2 rounded-sm bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isSubmitting
                ? isEditMode
                  ? "Updating..."
                  : "Creating..."
                : onSaved
                  ? "Save & Continue"
                  : isEditMode
                    ? "Update Collection"
                    : "Create Collection"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Label({
  children,
  required,
}: {
  children: string;
  required?: boolean;
}) {
  return (
    <label className="mb-1.5 block text-sm font-medium text-neutral-700">
      {children}
      {required ? (
        <span aria-hidden="true" className="ml-1 text-orange-600">
          *
        </span>
      ) : null}
    </label>
  );
}
