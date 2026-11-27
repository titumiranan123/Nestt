"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { usePermission } from "@/hooks/use-permission";
import { confirmAdminAction } from "@/lib/admin-swal";
import { mediaApi, type ImageUploadInput, type MediaKind } from "./api";

const mediaKey = (kind: MediaKind) => ["media", kind] as const;

type ImageBatch = {
  images: ImageUploadInput[];
  onUploaded: (id: string, path: string) => void;
};

type VideoUpload = {
  id: string;
  file: File;
  onProgress: (uploaded: number) => void;
};

export function useUploadImageBatch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ images, onUploaded }: ImageBatch) => {
      for (const image of images) {
        const upload = await mediaApi.uploadImage(image);
        onUploaded(image.id, upload.path);
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: mediaKey("IMAGE") }),
    meta: { successMessage: "Image batch uploaded." },
  });
}

export function useUploadVideo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, file, onProgress }: VideoUpload) => mediaApi.uploadVideo(id, file, onProgress),
    onSettled: () => queryClient.invalidateQueries({ queryKey: mediaKey("VIDEO") }),
    meta: { successMessage: "Video uploaded. The link is ready to share." },
  });
}

export function useMediaLibrary(kind: MediaKind, page: number, enabled: boolean) {
  return useQuery({
    queryKey: [...mediaKey(kind), page],
    queryFn: () => mediaApi.list(kind, page),
    enabled,
    staleTime: 0,
    meta: { silent: true },
  });
}

export function useDeleteMedia(kind: MediaKind, onDeleted: (id: string) => void) {
  const canDelete = usePermission("website:delete");
  const queryClient = useQueryClient();
  const deletion = useMutation({
    mutationFn: mediaApi.remove,
    onSuccess: (_, id) => onDeleted(id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: mediaKey(kind) }),
    meta: { successMessage: "Media deleted." },
  });

  async function confirmDelete(id: string, name: string) {
    if (!canDelete || deletion.isPending) return;
    const confirmed = await confirmAdminAction(
      kind === "IMAGE" ? "Delete this image?" : "Delete this video?",
      `${name} will be permanently deleted and its shared link will stop working.`,
    );
    if (confirmed) deletion.mutate(id);
  }

  return {
    canDelete,
    confirmDelete,
    deletingId: deletion.isPending ? deletion.variables : undefined,
  };
}
