import type { PublicNavigationItem } from "./public-navigation";
import { navigationHref } from "./public-navigation";

const linkClass = "transition-colors hover:text-[#f15a22] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f15a22]";
function NavLink({ item, onNavigate, className }: { item: PublicNavigationItem; onNavigate: () => void; className: string }) {
  return <a href={navigationHref(item)} target={item.openInNewTab ? "_blank" : undefined} rel={item.openInNewTab ? "noopener noreferrer" : undefined} onClick={onNavigate} className={`${linkClass} ${className}`}>{item.label}</a>;
}
function Descendants({ items, onNavigate }: { items: PublicNavigationItem[]; onNavigate: () => void }) {
  if (!items.length) return null;
  return <ul className="mt-2 space-y-[9px]">{items.map(item => <li key={item.id}><NavLink item={item} onNavigate={onNavigate} className="block text-[13px] leading-[1.35] font-normal text-[#77736d]"/>{item.children.length > 0 && <div className="pl-3"><Descendants items={item.children} onNavigate={onNavigate}/></div>}</li>)}</ul>;
}
export function DynamicMegaMenu({ item, onNavigate }: { item: PublicNavigationItem; onNavigate: () => void }) {
  return <div id={`mega-menu-${item.id}`} aria-labelledby={`navigation-${item.id}`} className="absolute inset-x-0 top-full z-20 hidden max-h-[calc(100dvh-76px)] overflow-y-auto bg-transparent text-[#252522] xl:block">
    <div className="mx-auto max-w-[1050px] bg-white px-6 py-5 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
      <div className="columns-3 gap-x-12">{item.children.map(child => <div key={child.id} className="mb-6 break-inside-avoid"><NavLink item={child} onNavigate={onNavigate} className="text-[13px] font-semibold"/>{child.children.length > 0 && <span aria-hidden="true" className="ml-1 text-sm">→</span>}<Descendants items={child.children} onNavigate={onNavigate}/></div>)}
      {item.featureTitle && <div className="mb-6 break-inside-avoid overflow-hidden rounded bg-[#f8f6f3]">{item.featureImage && <div aria-hidden="true" className="h-36 bg-cover bg-center" style={{ backgroundImage: `url(${JSON.stringify(item.featureImage)})` }}/>}<div className="p-4"><p className="font-semibold">{item.featureTitle}</p>{item.featureDescription && <p className="mt-2 text-sm text-[#77736d]">{item.featureDescription}</p>}{item.featureUrl && <a href={navigationHref({ ...item, type: "CUSTOM_URL", url: item.featureUrl })} onClick={onNavigate} className="mt-3 inline-block text-sm font-semibold text-[#f15a22]">{item.featureButtonText || "Explore"} →</a>}</div></div>}</div>
    </div></div>;
}
export function DynamicMobileMenu({ items, onNavigate }: { items: PublicNavigationItem[]; onNavigate: () => void }) {
  return <nav id="mobile-navigation" aria-label="Mobile navigation" className="absolute inset-x-0 top-full max-h-[calc(100dvh-65px)] overflow-y-auto border-t border-[#eae8e4] bg-white px-5 pb-6 text-[#252522] shadow-xl xl:hidden">{items.map(item => <details key={item.id} className="border-b border-[#eeece8]"><summary className="cursor-pointer py-5 text-base font-medium">{item.label}</summary><div className="pb-5"><NavLink item={item} onNavigate={onNavigate} className="text-sm font-semibold text-[#f15a22]"/><div className="grid gap-5 py-4 sm:grid-cols-2">{item.children.map(child => <div key={child.id}><NavLink item={child} onNavigate={onNavigate} className="text-sm font-semibold"/><Descendants items={child.children} onNavigate={onNavigate}/></div>)}</div></div></details>)}</nav>;
}
