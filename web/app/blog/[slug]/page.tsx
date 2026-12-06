import { SiteLoadingSignal } from "@/components/shared/SiteProgress";
import { Suspense } from "react";
import { ArrowLeft, ArrowUpRight, CalendarDays } from "lucide-react";
import { homePageFont } from "@/lib/fonts";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StorefrontChrome } from "@/components/navigation/StorefrontChrome";
import { ArticleBody, BlogCard, Eyebrow, Newsletter } from "@/components/editorial/Editorial";
import { getBlog, getBlogs } from "@/lib/public-blog";
import { JournalStoryState } from "@/components/editorial/JournalStoryState";
import "@/components/editorial/editorial.css";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> { const { slug } = await params; const { data: blog } = await getBlog(slug); return { title: blog?.metaTitle || (blog ? `${blog.title} | Nestt Journal` : "Nestt Journal"), description: blog?.metaDescription || blog?.excerpt || undefined }; }
export default function BlogDetailPage({ params }: Props) {
  return <Suspense fallback={<SiteLoadingSignal />}><BlogDetailContent params={params} /></Suspense>;
}
async function BlogDetailContent({ params }: Props) { const { slug } = await params; const result = await getBlog(slug); if (result.status === 404) notFound(); const blog = result.data; if (!blog) return <JournalStoryState />; const [related, latest] = await Promise.all([
  blog.category ? getBlogs(new URLSearchParams({ limit: "4", category: blog.category.slug }).toString()) : Promise.resolve(null),
  getBlogs(new URLSearchParams({ limit: "4" }).toString()),
]);
const seen = new Set([blog.id]);
const stories = [...(related?.data?.items || []), ...(latest.data?.items || [])].filter(item => {
  if (seen.has(item.id)) return false;
  seen.add(item.id);
  return true;
}).slice(0, 3);
const date = blog.publishedAt ? new Date(blog.publishedAt) : null;
const authorName = blog.author?.name?.trim() || "Nestt Editorial";
const authorInitials = authorName.split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase();
return <StorefrontChrome><main className={`${homePageFont.className} editorial journal-page`}><article className="editorial-shell"><nav className="article-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/blog">Journal</Link><span>/</span><span aria-current="page">{blog.title}</span></nav><header className="article-header"><Eyebrow>{blog.category?.name || "THE NESTT JOURNAL"}{blog.readingTimeMin ? ` / ${blog.readingTimeMin} MIN READ` : ""}</Eyebrow><h1>{blog.title}</h1><div className="article-byline"><div className="article-author"><span className="article-author-avatar" aria-hidden="true">{authorInitials}</span><div><span className="article-author-name">By {authorName}</span><span className="article-author-publication">Nestt Journal</span></div></div>{date && !Number.isNaN(date.getTime()) && <time className="article-date" dateTime={blog.publishedAt || undefined}><CalendarDays aria-hidden="true" size={16} strokeWidth={1.7} />{new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date)}</time>}</div></header><img className="article-hero" src={blog.coverImage || "/assets/hero/quality-living-room.webp"} alt="" /><ArticleBody content={blog.content} /><div className="article-back"><Link className="editorial-text-link" href="/blog"><ArrowLeft aria-hidden="true" size={16} /> Back to the journal</Link></div></article><div className="editorial-shell">{stories.length > 0 && <section className="related-stories"><div className="editorial-heading"><div><Eyebrow>KEEP EXPLORING</Eyebrow><h2>Related stories</h2></div><Link className="editorial-text-link" href="/blog">View all stories <ArrowUpRight aria-hidden="true" size={16} /></Link></div><div className="journal-grid">{stories.map(story => <BlogCard key={story.id} blog={story} />)}</div></section>}<Newsletter /></div></main></StorefrontChrome>; }

