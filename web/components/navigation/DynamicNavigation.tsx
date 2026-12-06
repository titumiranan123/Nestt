import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { MobileAccountLink } from "./MobileAccountLink";
import type { PublicNavigationItem } from "./public-navigation";
import { navigationHref } from "./public-navigation";

const linkClass = "transition-colors hover:text-[#f15a22] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f15a22]";
function NavLink({ item, onNavigate, className }: { item: PublicNavigationItem; onNavigate: () => void; className: string }) {
  return <a href={navigationHref(item)} target={item.openInNewTab ? "_blank" : undefined} rel={item.openInNewTab ? "noopener noreferrer" : undefined} onClick={onNavigate} className={`${linkClass} ${className}`}>{item.label}</a>;
}
function Descendants({ items, onNavigate }: { items: PublicNavigationItem[]; onNavigate: () => void }) {
  if (!items.length) return null;
  return <ul className="mt-2 space-y-[9px]">{items.map(item => <li key={item.id}><NavLink item={item} onNavigate={onNavigate} className="block text-sm leading-5 font-normal text-[#77736d]"/>{item.children.length > 0 && <div className="pl-3"><Descendants items={item.children} onNavigate={onNavigate}/></div>}</li>)}</ul>;
}
export function DynamicMegaMenu({ item, onNavigate }: { item: PublicNavigationItem; onNavigate: () => void }) {
  return <div id={`mega-menu-${item.id}`} aria-labelledby={`navigation-${item.id}`} className="absolute inset-x-0 top-full z-20 hidden max-h-[calc(100dvh-76px)] overflow-y-auto bg-white text-[#252522] shadow-[0_12px_30px_rgba(0,0,0,0.16)] xl:block">
    <div className="mx-auto w-full max-w-[1440px] px-6 py-6 lg:px-10">
      <div className="columns-3 gap-x-12">{item.children.map(child => <div key={child.id} className="mb-6 break-inside-avoid"><NavLink item={child} onNavigate={onNavigate} className="text-base font-semibold"/>{child.children.length > 0 && <span aria-hidden="true" className="ml-1 text-sm">→</span>}<Descendants items={child.children} onNavigate={onNavigate}/></div>)}
      {item.featureTitle && <div className="mb-6 break-inside-avoid overflow-hidden rounded bg-[#f8f6f3]">{item.featureImage && <div aria-hidden="true" className="h-36 bg-cover bg-center" style={{ backgroundImage: `url(${JSON.stringify(item.featureImage)})` }}/>}<div className="p-4"><p className="font-semibold">{item.featureTitle}</p>{item.featureDescription && <p className="mt-2 text-sm text-[#77736d]">{item.featureDescription}</p>}{item.featureUrl && <a href={navigationHref({ ...item, type: "CUSTOM_URL", url: item.featureUrl })} onClick={onNavigate} className="mt-3 inline-block text-sm font-semibold text-[#f15a22]">{item.featureButtonText || "Explore"} →</a>}</div></div>}</div>
    </div></div>;
}
function MobileTree({ items, onNavigate, depth = 0 }: { items: PublicNavigationItem[]; onNavigate: () => void; depth?: number }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  return <ul>{items.map(item => {
    const open = expanded === item.id;
    return <li key={item.id} className={depth === 0 ? "border-b border-[#eeeeee]" : ""}>
      <div className={`flex items-center justify-between gap-2 ${depth === 0 ? "min-h-[46px]" : "min-h-[48px]"}`}>
        <NavLink item={item} onNavigate={onNavigate} className={`min-w-0 flex-1 py-3 text-sm ${open ? "text-[#f15a22]" : "text-[#252522]"}`} />
        {item.children.length > 0 && <button type="button" aria-label={`${open ? "Collapse" : "Expand"} ${item.label}`} aria-expanded={open} aria-controls={`mobile-children-${item.id}`} onClick={() => setExpanded(open ? null : item.id)} className="grid size-10 shrink-0 place-items-center text-[#333] focus-visible:outline-2 focus-visible:outline-[#f15a22]"><span aria-hidden="true" className={`block size-2 border-b border-r border-current transition-transform ${open ? "-rotate-[135deg] text-[#f15a22]" : "rotate-45"}`}/></button>}
      </div>
      {open && <div id={`mobile-children-${item.id}`} className={depth === 0 ? "bg-[#f6f6f6] px-5 pb-3" : "pb-3"}>{depth === 0 ? <MobileTree items={item.children} onNavigate={onNavigate} depth={depth + 1}/> : <ul className="space-y-2">{item.children.map(child => <li key={child.id} className="bg-[#eeeeef] shadow-[inset_0_2px_6px_rgba(0,0,0,0.05)]"><NavLink item={child} onNavigate={onNavigate} className="block px-4 py-3 text-sm text-[#444]"/>{child.children.length > 0 && <div className="px-4 pb-3"><MobileTree items={child.children} onNavigate={onNavigate} depth={depth + 1}/></div>}</li>)}</ul>}</div>}
    </li>;
  })}</ul>;
}
export function DynamicMobileMenu({ items, onNavigate }: { items: PublicNavigationItem[]; onNavigate: () => void }) {
  const drawer = useRef<HTMLElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    close.current?.focus();
    return () => { document.body.style.overflow = previousOverflow; };
  }, []);
  return <div className="fixed inset-0 z-[100] xl:hidden">
    <div aria-hidden="true" className="absolute inset-0 bg-black/50" onClick={onNavigate}/>
    <nav ref={drawer} id="mobile-navigation" aria-label="Mobile navigation" aria-modal="true" role="dialog" className="absolute inset-y-0 left-0 flex w-[min(332px,85vw)] flex-col bg-white text-[#252522] shadow-2xl" onKeyDown={event => {
      if (event.key !== "Tab") return;
      const focusable = drawer.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
      if (!focusable?.length) return;
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }}>
      <div className="flex h-[74px] shrink-0 items-center justify-between border-b border-[#eeeeee] px-4">
        <a href="/" onClick={onNavigate} aria-label="Nestt home" className="relative block h-[29px] w-[110px] overflow-hidden"><Image src="/assets/figma-home/hero-logo.png" alt="" width={171} height={171} className="h-full w-full object-cover"/></a>
        <button ref={close} type="button" aria-label="Close navigation" onClick={onNavigate} className="grid size-10 place-items-center text-[28px] font-light leading-none text-[#888] focus-visible:outline-2 focus-visible:outline-[#f15a22]">×</button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6"><a href="/" onClick={onNavigate} className="block border-b border-[#eeeeee] py-4 text-sm text-[#f15a22]">Home</a><MobileTree items={items} onNavigate={onNavigate}/></div>
      <MobileAccountLink onNavigate={onNavigate} />
    </nav>
  </div>;
}
