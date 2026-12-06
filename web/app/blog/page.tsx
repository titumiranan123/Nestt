import { SiteLoadingSignal } from "@/components/shared/SiteProgress";
import { Suspense } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { homePageFont } from "@/lib/fonts";
import type { Metadata } from "next";
import Link from "next/link";
import { StorefrontChrome } from "@/components/navigation/StorefrontChrome";
import { BlogCard, Eyebrow, Newsletter } from "@/components/editorial/Editorial";
import { getBlogs, getBlogCategories } from "@/lib/public-blog";
import "@/components/editorial/editorial.css";
export const metadata: Metadata = { title: "The Nestt Journal | Ideas for your home", description: "Explore furniture ideas, room inspiration and stories from Nestt." };
type BlogPageProps = { searchParams: Promise<{ category?: string; page?: string }> };
export default function BlogPage({ searchParams }: BlogPageProps) {
  return <Suspense fallback={<SiteLoadingSignal />}><BlogListingContent searchParams={searchParams} /></Suspense>;
}
async function BlogListingContent({ searchParams }: BlogPageProps) {
  const query = await searchParams; const category = typeof query.category === "string" ? query.category : ""; const page = Math.max(1, Math.min(10000, Number.parseInt(query.page || "1", 10) || 1));
  const params = new URLSearchParams({ page: String(page), limit: "9", ...(category ? { category } : {}) });
  const [result, categories] = await Promise.all([getBlogs(params.toString()), getBlogCategories()]);
  const blogs = result.data?.items || []; const featured = !category && page === 1 ? blogs.find(b => b.isFeatured) || blogs[0] : undefined; const rest = featured ? blogs.filter(b => b.id !== featured.id) : blogs;
  const pageLink = (n: number) => `/blog?${new URLSearchParams({ ...(category ? { category } : {}), page: String(n) })}`;
  return <StorefrontChrome><main className={`${homePageFont.className} editorial journal-page`}><div className="editorial-shell"><header className="journal-header"><Eyebrow>IDEAS FOR EVERYDAY LIVING</Eyebrow><h1>The Nestt <em>Journal.</em></h1><p>Inspiration, stories and considered ideas for a home that feels like you.</p></header>{featured && <section className="journal-feature"><Link href={`/blog/${encodeURIComponent(featured.slug)}`} className="journal-feature-image"><img src={featured.coverImage || "/assets/hero/quality-living-room.webp"} alt="" /></Link><div><Eyebrow>FEATURED STORY / {featured.category?.name || "INSPIRATION"}</Eyebrow><h2><Link href={`/blog/${encodeURIComponent(featured.slug)}`}>{featured.title}</Link></h2>{featured.excerpt && <p>{featured.excerpt}</p>}<Link className="editorial-text-link" href={`/blog/${encodeURIComponent(featured.slug)}`}>Read the story <ArrowUpRight aria-hidden="true" size={16} /></Link></div></section>}<section className="journal-stories"><div className="editorial-heading"><div><Eyebrow>THE LATEST FROM NESTT</Eyebrow><h2>Stories for your space.</h2></div><p>Find something to inspire your next idea.</p></div><nav aria-label="Filter stories by category" className="journal-filters"><Link href="/blog" aria-current={!category ? "page" : undefined}>All stories</Link>{categories.data?.map(item => <Link key={item.slug} href={`/blog?category=${encodeURIComponent(item.slug)}`} aria-current={category === item.slug ? "page" : undefined}>{item.name}</Link>)}</nav>{!result.data ? <p className="journal-empty">Stories are temporarily unavailable. Please try again later.</p> : rest.length ? <div className="journal-grid">{rest.map(blog => <BlogCard key={blog.id} blog={blog} />)}</div> : !featured ? <p className="journal-empty">No stories found yet. Explore another topic or check back soon.</p> : null}{result.data && (page > 1 || page < result.data.pages) && <nav className="journal-pagination" aria-label="Stories pages">{page > 1 && <Link href={pageLink(page - 1)}><ArrowLeft aria-hidden="true" size={16} /> Previous</Link>}<span>Page {page} of {result.data.pages}</span>{page < result.data.pages && <Link href={pageLink(page + 1)}>Next <ArrowRight aria-hidden="true" size={16} /></Link>}</nav>}</section><Newsletter /></div></main></StorefrontChrome>;
}
