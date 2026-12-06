export type PublicNavigationItem = {
  id: string; label: string; type: "CATEGORY" | "PAGE" | "CUSTOM_URL"; url: string | null;
  category: { slug: string } | null; openInNewTab: boolean; children: PublicNavigationItem[];
  featureImage: string | null; featureTitle: string | null; featureDescription: string | null;
  featureButtonText: string | null; featureUrl: string | null;
};

export function navigationHref(item: PublicNavigationItem): string {
  if (item.type === "CATEGORY") return item.category?.slug ? `/products?category=${encodeURIComponent(item.category.slug)}` : "/products";
  const url = item.url ?? "";
  if (url.startsWith("/") && !url.startsWith("//") && !url.includes("\\")) return url;
  try { const parsed = new URL(url); if (["http:", "https:"].includes(parsed.protocol) && !parsed.username && !parsed.password) return url; } catch { /* Invalid destinations are disabled. */ }
  return "#";
}
export function isNavigationItem(value: unknown, depth = 0): value is PublicNavigationItem {
  if (!value || typeof value !== "object" || depth > 12) return false;
  const item = value as Record<string, unknown>;
  return typeof item.id === "string" && typeof item.label === "string" && ["CATEGORY", "PAGE", "CUSTOM_URL"].includes(String(item.type)) && Array.isArray(item.children) && item.children.every(child => isNavigationItem(child, depth + 1));
}
