import type { PublicNavigationItem } from "./public-navigation";
import { navigationHref } from "./public-navigation";

function NavLink({ item, onNavigate, className }: { item: PublicNavigationItem; onNavigate: () => void; className: string }) {
  return <a href={navigationHref(item)} target={item.openInNewTab ? "_blank" : undefined} rel={item.openInNewTab ? "noopener noreferrer" : undefined} onClick={onNavigate} className={className}>{item.label}</a>;
}
function Descendants({ items, onNavigate }: { items: PublicNavigationItem[]; onNavigate: () => void }) {
  if (!items.length) return null;
  return <ul className="mt-2 space-y-2">{items.map(item => <li key={item.id}><NavLink item={item} onNavigate={onNavigate} className="text-sm text-[#77736d] hover:text-[#f15a22] focus-visible:outline-2 focus-visible:outline-[#f15a22]"/><div className="pl-3"><Descendants items={item.children} onNavigate={onNavigate}/></div></li>)}</ul>;
}
export function DynamicMegaMenu({ item, onNavigate }: { item: PublicNavigationItem; onNavigate: () => void }) {
  return <div id={`mega-menu-${item.id}`} aria-labelledby={`navigation-${item.id}`} className="absolute inset-x-0 top-full z-20 hidden max-h-[calc(100dvh-76px)] overflow-y-auto border-t border-[#eeeae5] bg-white text-[#252522] shadow-[0_24px_40px_-24px_rgba(0,0,0,0.28)] xl:block">
    <div className="mx-auto max-w-[1440px] px-10 py-8"><div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[#eeeae5] pb-4"><p className="text-lg font-semibold">{item.label}</p><NavLink item={item} onNavigate={onNavigate} className="text-sm font-medium text-[#f15a22] hover:underline"/></div>
      <div className="mt-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">{item.children.map(child => <div key={child.id} className="break-inside-avoid"><NavLink item={child} onNavigate={onNavigate} className="text-sm font-semibold hover:text-[#f15a22] focus-visible:outline-2 focus-visible:outline-[#f15a22]"/><Descendants items={child.children} onNavigate={onNavigate}/></div>)}
      {item.featureTitle && <div className="overflow-hidden rounded bg-[#f8f6f3]">{item.featureImage && <div role="img" aria-label="" className="h-36 bg-cover bg-center" style={{ backgroundImage: `url(${JSON.stringify(item.featureImage)})` }}/>}<div className="p-4"><p className="font-semibold">{item.featureTitle}</p>{item.featureDescription && <p className="mt-2 text-sm text-[#77736d]">{item.featureDescription}</p>}{item.featureUrl && <a href={navigationHref({ ...item, type: "CUSTOM_URL", url: item.featureUrl })} onClick={onNavigate} className="mt-3 inline-block text-sm font-semibold text-[#f15a22]">{item.featureButtonText || "Explore"} →</a>}</div></div>}</div>
    </div></div>;
}
export function DynamicMobileMenu({ items, onNavigate }: { items: PublicNavigationItem[]; onNavigate: () => void }) {
  return <nav id="mobile-navigation" aria-label="Mobile navigation" className="absolute inset-x-0 top-full max-h-[calc(100dvh-65px)] overflow-y-auto border-t border-[#eae8e4] bg-white px-5 pb-6 text-[#252522] shadow-xl xl:hidden">{items.map(item => <details key={item.id} className="border-b border-[#eeece8]"><summary className="cursor-pointer py-5 text-base font-medium">{item.label}</summary><div className="pb-5"><NavLink item={item} onNavigate={onNavigate} className="text-sm font-semibold text-[#f15a22]"/><div className="grid gap-5 py-4 sm:grid-cols-2">{item.children.map(child => <div key={child.id}><NavLink item={child} onNavigate={onNavigate} className="text-sm font-semibold"/><Descendants items={child.children} onNavigate={onNavigate}/></div>)}</div></div></details>)}</nav>;
}
