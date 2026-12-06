import "server-only";
import { catalogImageUrl } from "@/lib/catalog";
import { renderClientHeaders } from "@/lib/backend-context";
import { HeroSection, type HeroSlide } from "./HeroSection";

const fallback: HeroSlide[] = [
  { id: "fallback-living", type: "IMAGE", url: "/assets/figma-home/room-living.png", alt: "A bright living room", title: "Quality You Can Feel", description: "Reimagine your interiors with distinctive furniture, inspiring designs, and details.", buttonText: "Shop Now", href: "/products" },
  { id: "fallback-hero", type: "IMAGE", url: "/assets/figma-home/hero-banner.png", alt: "A warmly styled living room", title: "Quality You Can Feel", description: "Reimagine your interiors with distinctive furniture, inspiring designs, and details.", buttonText: "Shop Now", href: "/products" },
  { id: "fallback-dining", type: "IMAGE", url: "/assets/figma-home/room-dining.png", alt: "A timber dining table in a sunlit room", title: "Quality You Can Feel", description: "Reimagine your interiors with distinctive furniture, inspiring designs, and details.", buttonText: "Shop Now", href: "/products" },
];

type Ad = { id: string; title: string | null; subtitle: string | null; description: string | null; buttonText: string | null; brand: { name: string; slug: string } | null; category: { slug: string } | null; products: { product: { id: string; slug: string } }[]; assets: { id: string; type: "IMAGE" | "VIDEO"; url: string; alt: string | null }[] };

async function loadSlides(): Promise<HeroSlide[] | null> {
  const backend = process.env.BACKEND_API_URL?.replace(/\/+$/, "");
  if (!backend) return null;
  try {
    const response = await fetch(`${backend}/public/hero-ads`, { cache: "no-store", headers: await renderClientHeaders(), signal: AbortSignal.timeout(4000) });
    if (!response.ok) return null;
    const data: unknown = await response.json();
    if (!Array.isArray(data)) return null;
    return (data as Ad[]).flatMap((ad) => {
      if (!ad || typeof ad.id !== "string" || !Array.isArray(ad.assets) || !Array.isArray(ad.products)) return [];
      const productIds = ad.products.flatMap((entry) => typeof entry?.product?.id === "string" ? [entry.product.id] : []);
      const query = new URLSearchParams();
      if (ad.category?.slug) query.set("category", ad.category.slug);
      else if (productIds.length) productIds.forEach((id) => query.append("product", id));
      else if (ad.brand?.slug) query.set("brand", ad.brand.slug);
      const href = `/products${query.size ? `?${query}` : ""}`;
      return ad.assets.flatMap((asset) => {
        const url = catalogImageUrl(asset?.url);
        if (!url || (asset.type !== "IMAGE" && asset.type !== "VIDEO")) return [];
        return [{ id: `${ad.id}-${asset.id}`, type: asset.type, url, alt: asset.alt ?? "", title: ad.title, subtitle: ad.subtitle, description: ad.description, buttonText: ad.buttonText, brand: ad.brand?.name, href }];
      });
    });
  } catch { return null; }
}

export async function HeroSectionData({ designPreview }: { designPreview: boolean }) {
  const slides = designPreview ? fallback : await loadSlides();
  return <HeroSection slides={slides ?? fallback} />;
}
export function HeroSectionFallback() { return <HeroSection slides={fallback} />; }
