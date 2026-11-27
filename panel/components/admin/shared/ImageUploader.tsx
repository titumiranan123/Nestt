"use client";

import Image from "next/image";
import { CloudUpload, Trash2, Upload } from "lucide-react";
import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { usePermission } from "@/hooks/use-permission";
import { mediaApi, mediaImageSrc } from "@/features/media/api";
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
  showUrl = true,
}: {
  value: string;
  onChange: (value: string) => void;
  title: string;
  className?: string;
  previewClassName?: string;
  imageFit?: "cover" | "contain";
  onPendingChange?: (pending: boolean) => void;
  showUrl?: boolean;
}) {
  const upload = usePermission("website:create");
  const [pending, setPending] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  async function uploadFile(file?: File) {
    if (!file || pending || !upload) return;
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

  function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    void uploadFile(file);
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (!upload || pending) return;
    if (event.dataTransfer.files.length !== 1) {
      void toastError("Choose one image at a time.");
      return;
    }
    void uploadFile(event.dataTransfer.files[0]);
  }

  const visible = canPreviewImage(value);
  return (
    <div className="space-y-2">
      <div
        className={`relative grid place-items-center overflow-hidden rounded-xl border border-dashed p-4 transition-colors ${dragging ? "border-secondary bg-secondary/10" : "border-gray-300 bg-gray-50"} ${className}`}
        onDragOver={(event) => { event.preventDefault(); if (upload && !pending) setDragging(true); }}
        onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false); }}
        onDrop={onDrop}
      >
        {visible ? (
          <Image
            src={mediaImageSrc(value)}
            alt={title}
            fill
            sizes="420px"
            unoptimized
            className={previewClassName}
            style={{ objectFit: imageFit }}
          />
        ) : (
          <div className="flex flex-col items-center text-center">
            <CloudUpload size={32} strokeWidth={1.7} className="mb-3 text-secondary" aria-hidden="true" />
            <p className="text-sm font-medium leading-5 text-gray-900">{pending ? "Uploading image…" : `Upload ${title}`}</p>
            {upload && !pending && <p className="mt-1 text-sm font-normal leading-5 text-gray-500">Drag &amp; drop an image, or <span className="font-medium text-secondary">browse</span></p>}
            <p className="mt-1 text-xs font-normal leading-4 text-gray-500">JPG, PNG, WEBP or GIF · max 5 MB</p>
          </div>
        )}
        {upload && !visible && (
          <button
            type="button"
            aria-label={`Choose ${title}`}
            disabled={pending}
            className="absolute inset-0 cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-secondary disabled:cursor-wait"
            onClick={() => fileInput.current?.click()}
          />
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
        {showUrl && <input
          type="url"
          className="admin-input min-w-0"
          aria-label={`${title} URL`}
          placeholder="https://…"
          value={value.startsWith("/media/") ? "" : value}
          disabled={pending}
          onChange={(event) => onChange(event.target.value)}
        />}
        {upload && visible && (
          <button type="button" className="admin-btn-secondary cursor-pointer px-3" disabled={pending} onClick={() => fileInput.current?.click()}>
            <Upload size={16} />
            <span className="text-sm">{pending ? "Uploading…" : "Change image"}</span>
          </button>
        )}
      </div>
      {upload && <input ref={fileInput} type="file" className="sr-only" aria-label={`Upload ${title}`} accept={imageFileTypes.join(",")} disabled={pending} onChange={onFile} />}
    </div>
  );
}
