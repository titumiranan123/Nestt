"use client";

import Image from "next/image";
import { ImageDown, Trash2, Upload } from "lucide-react";
import { useState, type ChangeEvent } from "react";
import { catalogImageSrc } from "@/features/catalog-groups/api";
import { useCatalogPermissions } from "@/features/catalog-groups/hooks";
import { mediaApi } from "@/features/media/api";
import { toastError } from "@/lib/alert";
import { getErrorMessage } from "@/lib/api/errors";

export const imageFileTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];

export async function uploadCatalogImage(
  file: File,
  batchId: string,
  position: number,
  primary: boolean,
) {
  if (
    !imageFileTypes.includes(file.type) ||
    !file.size ||
    file.size > 5 * 1024 * 1024
  ) {
    throw new Error("Choose a JPG, PNG, WEBP, or GIF image up to 5 MB.");
  }
  const uploaded = await mediaApi.uploadImage({
    id: crypto.randomUUID(),
    file,
    primary,
    batchId,
    position,
  });
  return uploaded.path;
}

export function canPreviewImage(url: string) {
  return url.startsWith("/media/") || /^https?:\/\//i.test(url);
}

export default function ImageUploader({
  value,
  onChange,
  title,
  className = "aspect-[2/1] w-full",
  previewClassName = "",
  imageFit = "contain",
  onPendingChange,
}: {
  value: string;
  onChange: (value: string) => void;
  title: string;
  className?: string;
  previewClassName?: string;
  imageFit?: "cover" | "contain";
  onPendingChange?: (pending: boolean) => void;
}) {
  const { upload } = useCatalogPermissions();
  const [pending, setPending] = useState(false);

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || pending) return;
    setPending(true);
    onPendingChange?.(true);
    try {
      onChange(await uploadCatalogImage(file, crypto.randomUUID(), 0, true));
    } catch (error) {
      void toastError(getErrorMessage(error, "Image upload failed."));
    } finally {
      onPendingChange?.(false);
      setPending(false);
    }
  }

  const visible = canPreviewImage(value);
  return (
    <div className="space-y-2">
      <div
        className={`relative grid place-items-center overflow-hidden rounded-lg border border-dashed border-gray-300 bg-gray-50 ${className}`}
      >
        {visible ? (
          <Image
            src={catalogImageSrc(value)}
            alt={title}
            fill
            sizes="420px"
            unoptimized
            className={previewClassName}
            style={{ objectFit: imageFit }}
          />
        ) : (
          <span className="flex items-center gap-2 text-sm text-gray-500">
            <ImageDown size={18} />
            {pending ? "Uploading…" : "No image selected"}
          </span>
        )}
        {value && (
          <button
            aria-label={`Remove ${title}`}
            type="button"
            className="absolute right-2 top-2 rounded-md bg-white p-2 text-red-600 shadow"
            disabled={pending}
            onClick={() => onChange("")}
          >
            <Trash2 size={14} />
          </button>
        )}
      </div>
      <div className="flex max-w-[420px] gap-2">
        <input
          type="url"
          className="admin-input min-w-0"
          aria-label={`${title} URL`}
          placeholder="https://…"
          value={value.startsWith("/media/") ? "" : value}
          disabled={pending}
          onChange={(event) => onChange(event.target.value)}
        />
        {upload && (
          <label
            className="admin-btn-secondary cursor-pointer px-3"
            title={`Upload ${title}`}
          >
            <Upload size={16} />
            <span className="sr-only">{`Upload ${title}`}</span>
            <input
              type="file"
              className="sr-only"
              accept={imageFileTypes.join(",")}
              disabled={pending}
              onChange={onFile}
            />
          </label>
        )}
      </div>
    </div>
  );
}
