import Link from "next/link";
import Image from "next/image";
import { homePageFont } from "@/lib/fonts";
import { HomePageNewsletterForm } from "./HomePageNewsletterForm";
import { HomePageDesignIcon } from "./nestt-furniture-home-page-icons";

const footerGroups = [
  { title: "Spatial Suites", links: [
    { label: "Living Room Suites", href: "/products?category=sofas-sectionals" },
    { label: "Master Bedroom Sets", href: "/products?category=beds-bedroom" },
    { label: "Solid Teak Dining", href: "/products?category=tables" },
    { label: "SmartFit Transforming", href: "/room-planner" },
    { label: "Door & Solid Wood", href: "/products?category=storage-cabinets" },
    { label: "Office Furniture", href: "/products?category=chairs-ottomans" },
  ] },
  { title: "Experience Centers", links: [
    { label: "Store Locator", href: "/showrooms" },
    { label: "Room Planner", href: "/room-planner" },
    { label: "Our Story", href: "/about" },
    { label: "The Nestt Journal", href: "/blog" },
    { label: "Warranty & Care", href: "/#service-benefits" },
    { label: "Care & Cleaning Guide", href: "/#inspiration" },
    { label: "Book an Interior Architect", href: "mailto:care@nestt.com" },
  ] },
];

export function NesttFurnitureHomePageFooter() {
  return (
    <footer className={`${homePageFont.className} border-t border-white/10 bg-[#141517] py-4 text-white [font-variation-settings:'opsz'_14]`}>
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 px-5 sm:px-6">
        <div className="grid items-start gap-8 sm:grid-cols-2 lg:min-h-[190.5px] lg:grid-cols-5 lg:gap-8">
          <div className="grid justify-items-start gap-4 sm:col-span-2 lg:pr-6">
            <Link href="/" className="relative block h-9 w-[136px] overflow-hidden" aria-label="Nestt home"><Image src="/assets/figma-home/hero-logo.png" alt="" width={171} height={171} className="absolute left-[-12.52%] top-[-186.36%] h-[472.87%] w-[125.15%] max-w-none" /></Link>
            <p className="max-w-[448px] text-sm leading-6 text-white/70">
              Leader in modern furniture design, CNC precision robotic timber joinery, and ergonomic luxury. Transforming homes and workspaces across Bangladesh, USA, Canada, India, and Bhutan since 1989.
            </p>
            <div id="footer-contact" className="grid gap-2 pt-2 text-sm font-semibold leading-5">
              <a className="inline-flex items-center gap-2 hover:underline" href="tel:+8809678777777"><HomePageDesignIcon name="phone" />Customer Service: 09 678 7777 77</a>
              <a className="inline-flex items-center gap-2 hover:underline" href="mailto:care@nestt.com"><HomePageDesignIcon name="email" />care@nestt.com</a>
            </div>
          </div>
          {footerGroups.map(({ title, links }) => (
            <div key={title} className="grid gap-3">
              <h2 className="text-sm font-bold uppercase leading-5 tracking-[0.6px]">{title}</h2>
              <ul className="grid gap-2 text-sm leading-6 text-white/70">
                {links.map(({ href, label }) => <li key={label}><Link className="hover:text-white hover:underline" href={href}>{label}</Link></li>)}
              </ul>
            </div>
          ))}
          <div className="grid gap-3">
            <h2 className="text-sm font-bold uppercase leading-5 tracking-[0.6px]">Nestt Monograph</h2>
            <p className="max-w-[205px] text-sm leading-6 text-white/70">Sign up to receive catalog updates and design tips.</p>
            <HomePageNewsletterForm footer />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-8">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm leading-5 text-white/60">
            <span>Privacy Policy</span><span aria-hidden="true">•</span>
            <span>Terms of Sale</span><span aria-hidden="true">•</span>
            <Link className="hover:text-white hover:underline" href="/sitemap.xml">Sitemap</Link><span aria-hidden="true">•</span>
            <span>© 2025 NESTT. All Rights Reserved.</span>
          </div>
          <div className="flex flex-wrap gap-3 text-[13px] leading-5 text-white/80">
            <span className="inline-flex items-center gap-1 rounded border border-white/10 bg-white/5 px-2.5 py-1"><HomePageDesignIcon name="security" />100% Secure Checkout</span>
            <span className="inline-flex items-center gap-1 rounded border border-white/10 bg-white/5 px-2.5 py-1"><HomePageDesignIcon name="delivery" />White-Glove Delivery</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
