"use client";

import { ArrowDown, ArrowUp, ImagePlus, Star, Trash2 } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { catalogImageSrc } from "@/features/catalog-groups/api";
import { useCatalogPermissions } from "@/features/catalog-groups/hooks";
import { toastError } from "@/lib/alert";
import { getErrorMessage } from "@/lib/api/errors";
import { imageFileTypes, uploadCatalogImage } from "@/components/admin/shared/ImageUploader";

export type BundleImage = {
  url: string;
  type?: "image" | "video" | "product";
  alt?: string;
  position?: number;
  isPrimary?: boolean;
};

export default function BundleImages({
  title,
  value,
  onChange,
  maxFiles,
  onPendingChange,
}: {
  title: string;
  value: BundleImage[];
  onChange: (images: BundleImage[]) => void;
  maxFiles: number;
  onPendingChange: (pending: boolean) => void;
}) {
  const { upload } = useCatalogPermissions();
  const [pending, setPending] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [dragging, setDragging] = useState(false);

  function append(images: BundleImage[]) {
    onChange([...value, ...images]);
  }

  async function uploadFiles(files: FileList | null) {
    if (!upload || !files?.length || pending) return;
    if (files.length > maxFiles - value.length) {
      void toastError(`You can add up to ${maxFiles} images.`);
      return;
    }
    setPending(true);
    onPendingChange(true);
    const batchId = crypto.randomUUID();
    const added: BundleImage[] = [];
    try {
      for (const file of Array.from(files)) {
        const position = value.length + added.length;
        try {
          const url = await uploadCatalogImage(
            file,
            batchId,
            position,
            position === 0,
          );
          added.push({
            url,
            alt: file.name.replace(/\.[^.]+$/, "").slice(0, 255),
            isPrimary: position === 0,
          });
        } catch (error) {
          void toastError(getErrorMessage(error, "Image upload failed."));
        }
      }
      if (added.length) append(added);
    } finally {
      onPendingChange(false);
      setPending(false);
    }
  }

  function remove(index: number) {
    const remaining = value.filter((_, position) => position !== index);
    onChange(
      remaining.some((item) => item.isPrimary)
        ? remaining
        : remaining.map((item, position) => ({
            ...item,
            isPrimary: position === 0,
          })),
    );
  }

  function move(index: number, offset: -1 | 1) {
    const ordered = [...value];
    const next = index + offset;
    if (next < 0 || next >= ordered.length) return;
    [ordered[index], ordered[next]] = [ordered[next], ordered[index]];
    onChange(ordered);
  }

  function addUrl() {
    const url = imageUrl.trim();
    if (!/^https?:\/\//i.test(url) || !URL.canParse(url) || url.length > 500) {
      void toastError("Enter a valid image URL.");
      return;
    }
    append([{ url, isPrimary: value.length === 0 }]);
    setImageUrl("");
  }

  const full = value.length >= maxFiles;
  return (
    <div className="space-y-3">
      <h2 className="admin-section-title">{title}</h2>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {value.map((item, index) => (
          <div
            key={`${item.url}-${index}`}
            className="overflow-hidden rounded-lg border border-line"
          >
            <div className="relative aspect-video bg-gray-50">
              {item.type === "video" ? (
                <video
                  className="h-full w-full object-contain"
                  src={catalogImageSrc(item.url)}
                  controls
                />
              ) : (
                <Image
                  src={catalogImageSrc(item.url)}
                  alt={item.alt || `Bundle image ${index + 1}`}
                  fill
                  unoptimized
                  sizes="300px"
                  className="object-contain"
                />
              )}
            </div>
            <div className="space-y-2 p-2">
              <input
                aria-label={`Image ${index + 1} alt text`}
                placeholder="Alt text"
                className="admin-input min-w-0"
                value={item.alt ?? ""}
                maxLength={255}
                disabled={pending}
                onChange={(event) =>
                  onChange(
                    value.map((image, position) =>
                      position === index
                        ? { ...image, alt: event.target.value }
                        : image,
                    ),
                  )
                }
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="p-1 text-gray-500 disabled:opacity-30"
                  aria-label={`Move image ${index + 1} up`}
                  disabled={pending || index === 0}
                  onClick={() => move(index, -1)}
                >
                  <ArrowUp size={17} />
                </button>
                <button
                  type="button"
                  className="p-1 text-gray-500 disabled:opacity-30"
                  aria-label={`Move image ${index + 1} down`}
                  disabled={pending || index === value.length - 1}
                  onClick={() => move(index, 1)}
                >
                  <ArrowDown size={17} />
                </button>
                <button
                  type="button"
                  className={`ml-auto p-1 ${item.isPrimary ? "text-accent" : "text-gray-500"}`}
                  disabled={pending}
                  aria-label={`Set image ${index + 1} as primary`}
                  aria-pressed={!!item.isPrimary}
                  onClick={() =>
                    onChange(
                      value.map((image, position) => ({
                        ...image,
                        isPrimary: position === index,
                      })),
                    )
                  }
                >
                  <Star size={17} />
                </button>
                <button
                  type="button"
                  className="p-1 text-red-600"
                  aria-label={`Remove image ${index + 1}`}
                  disabled={pending}
                  onClick={() => remove(index)}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <input
          className="admin-input min-w-0 flex-1"
          type="url"
          placeholder="https://…"
          aria-label="Bundle image URL"
          value={imageUrl}
          onChange={(event) => setImageUrl(event.target.value)}
          disabled={pending || full}
        />
        <button
          type="button"
          className="admin-btn-secondary"
          onClick={addUrl}
          disabled={pending || full || !imageUrl.trim()}
        >
          Add URL
        </button>
      </div>
      {upload && (
        <label
          className={`flex items-center justify-center gap-2 rounded-lg border border-dashed p-5 text-sm font-semibold transition ${
            dragging
              ? "border-accent bg-orange-50 text-accent"
              : "border-gray-300 bg-gray-50 text-gray-600"
          } ${pending || full ? "opacity-60" : "cursor-pointer"}`}
          onDragOver={(event) => {
            event.preventDefault();
            if (!pending && !full) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            if (!full) void uploadFiles(event.dataTransfer.files);
          }}
        >
          <ImagePlus size={18} />
          {pending
            ? "Uploading…"
            : full
              ? `${maxFiles} image limit reached`
              : "Drop images here or click to upload"}
          <input
            type="file"
            multiple
            className="sr-only"
            accept={imageFileTypes.join(",")}
            onChange={(event) => {
              void uploadFiles(event.currentTarget.files);
              event.currentTarget.value = "";
            }}
            disabled={pending || full}
          />
        </label>
      )}
    </div>
  );
}
