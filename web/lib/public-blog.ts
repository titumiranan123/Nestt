import "server-only";
import { cache } from "react";
import { renderClientHeaders } from "@/lib/backend-context";

export type Blog = { id: string; slug: string; title: string; content: string; excerpt: string | null; coverImage: string | null; isFeatured: boolean; readingTimeMin: number | null; publishedAt: string | null; metaTitle: string | null; metaDescription: string | null; author: { name: string | null } | null; category: { name: string; slug: string } | null };
export type Category = { name: string; slug: string };
export type BlogList = { items: Blog[]; total: number; pages: number };
async function request<T>(path: string): Promise<{ data: T | null; status: number }> {
  const base = process.env.BACKEND_API_URL?.replace(/\/+$/, "");
  if (!base) return { data: null, status: 0 };
  try {
    const response = await fetch(`${base}${path}`, { cache: "no-store", headers: await renderClientHeaders(), signal: AbortSignal.timeout(4000) });
    return { data: response.ok ? await response.json() as T : null, status: response.status };
  } catch { return { data: null, status: 0 }; }
}
export const getBlog = cache((slug: string) => request<Blog>(`/blogs/${encodeURIComponent(slug)}`));
export const getBlogs = (query = "") => request<BlogList>(`/blogs?${query}`);
export const getBlogCategories = () => request<Category[]>("/blogs/categories");
