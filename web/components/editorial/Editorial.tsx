import { ArrowUpRight, Clock3 } from "lucide-react";
import Link from "next/link";
import type { Blog } from "@/lib/public-blog";
import { HomePageNewsletterForm } from "@/components/home-page/HomePageNewsletterForm";

export function Eyebrow({ children }: { children: React.ReactNode }) { return <p className="editorial-eyebrow">{children}</p>; }
export function ArrowLink({ href, children }: { href: string; children: React.ReactNode }) { return <Link className="editorial-button" href={href}>{children}<ArrowUpRight aria-hidden="true" size={16} /></Link>; }
export function BlogCard({ blog }: { blog: Blog }) { return <article className="editorial-card"><Link href={`/blog/${encodeURIComponent(blog.slug)}`} className="editorial-card-image"><img src={blog.coverImage || "/assets/hero/quality-living-room.webp"} alt="" /></Link><div className="editorial-card-copy"><Eyebrow>{blog.category?.name || "The Nestt Journal"}</Eyebrow><h3><Link href={`/blog/${encodeURIComponent(blog.slug)}`}>{blog.title}</Link></h3>{blog.excerpt && <p>{blog.excerpt}</p>}<span className="editorial-meta">{blog.readingTimeMin ? <><Clock3 aria-hidden="true" size={14} /> {blog.readingTimeMin} min read</> : "Nestt Journal"} <span aria-hidden="true">—</span> Read story <ArrowUpRight aria-hidden="true" size={14} /></span></div></article>; }
export function Newsletter() { return <section className="editorial-newsletter"><div><Eyebrow>THE DESIGN CIRCLE</Eyebrow><h2>Make room for inspiration.</h2><p>Discover fresh ideas and thoughtful design for the spaces you call home.</p></div><HomePageNewsletterForm /></section>; }
export function ArticleBody({ content }: { content: string }) {
  const blocks = content.replace(/\r\n?/g, "\n").split(/\n\s*\n/).map(block => block.trim()).filter(Boolean);
  return <div className="editorial-article-body">{blocks.map((block, index) => {
    const heading = block.match(/^##[ \t]+([^\n]+)(?:\n([\s\S]*))?$/);
    if (heading) return <section key={index}><h2>{heading[1]}</h2>{heading[2]?.trim() && <p>{heading[2].trim()}</p>}</section>;
    if (/^>[ \t]?/.test(block)) return <blockquote key={index}>{block.split("\n").map(line => line.replace(/^>[ \t]?/, "")).join(" ")}</blockquote>;
    return <p key={index}>{block}</p>;
  })}</div>;
}
