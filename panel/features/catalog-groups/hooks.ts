"use client";

import { useEffect, useState } from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { confirmAdminAction } from "@/lib/admin-swal";
import { apiClient } from "@/lib/api/client";
import { catalogRequest, type CatalogMethod } from "./api";

export function useDebounce<T>(value: T, delay = 250) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export function useCatalogPermissions() {
  const { data } = useSession();
  const permissions = data?.user.permissions ?? [];
  return {
    create: permissions.includes("products:create"),
    update: permissions.includes("products:update"),
    remove: permissions.includes("products:delete"),
    upload: permissions.includes("website:create"),
  };
}

export function useGetData<T>({
  queryKey,
  url,
  enabled = true,
}: {
  queryKey: QueryKey;
  url: string;
  enabled?: boolean;
}) {
  return useQuery({
    queryKey,
    queryFn: ({ signal }) => apiClient<T>(url, { signal }),
    enabled,
    meta: { silent: true },
  });
}

type MutationOptions<TResult> = {
  url: string;
  invalidateKeys: QueryKey[];
  successMessage: string;
  onSuccess?: (result: TResult) => void;
};

type CatalogMutationOptions<TVariables, TResult> = Omit<
  MutationOptions<TResult>,
  "url"
> & {
  request: (input: TVariables) => {
    method: CatalogMethod;
    url: string;
    data?: unknown;
  };
};

export function useApiMutation<TVariables, TResult = unknown>({
  request,
  invalidateKeys,
  successMessage,
  onSuccess,
}: CatalogMutationOptions<TVariables, TResult>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: TVariables) => {
      const { method, url, data } = request(input);
      return catalogRequest<TResult>(method, url, data);
    },
    onSuccess: async (result) => {
      await Promise.all(
        invalidateKeys.map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      );
      onSuccess?.(result);
    },
    meta: { successMessage },
  });
}

export function usePostData<TData, TResult = unknown>({
  url,
  ...options
}: MutationOptions<TResult>) {
  return useApiMutation<TData, TResult>({
    ...options,
    request: (data) => ({ method: "POST", url, data }),
  });
}

export function usePatchData<TData, TResult = unknown>({
  url,
  ...options
}: MutationOptions<TResult>) {
  return useApiMutation<{ id: string; data?: TData }, TResult>({
    ...options,
    request: ({ id, data }) => ({ method: "PATCH", url: `${url}/${id}`, data }),
  });
}

export function useDeleteData({
  url,
  confirmTitle,
  confirmText,
  ...options
}: MutationOptions<unknown> & {
  confirmTitle: string;
  confirmText?: string;
}) {
  const mutation = useApiMutation<string>({
    ...options,
    request: (id) => ({ method: "DELETE", url: `${url}/${id}` }),
  });
  return {
    ...mutation,
    async mutate({ id, name }: { id: string; name: string }) {
      if (
        await confirmAdminAction(confirmTitle, confirmText ?? `Delete ${name}?`)
      )
        mutation.mutate(id);
    },
  };
}
