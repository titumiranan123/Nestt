"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { homePageFont, siteFont } from "@/lib/fonts";
import type { CatalogProduct } from "@/lib/catalog";
import { ArIcon } from "@/components/shared/ArIcon";
import {
  HomePageBagIcon,
  HomePageChevronDownIcon,
  HomePageDesignIcon,
  HomePageMenuIcon,
  HomePageSearchIcon,
  HomePageUserIcon,
} from "@/components/home-page/nestt-furniture-home-page-icons";
import { MegaMenu } from "./MegaMenu";
import { MobileMenu } from "./MobileMenu";
import { navigationItems } from "./navigation-data";
import { DynamicMegaMenu, DynamicMobileMenu } from "./DynamicNavigation";
import { isNavigationItem, navigationHref, type PublicNavigationItem } from "./public-navigation";
import { useCart } from "@/components/cart/CartProvider";

function withoutDefaultItems(items: PublicNavigationItem[]): PublicNavigationItem[] {
  return items.filter(item => item.label.trim().toLowerCase() !== "default")
    .map(item => ({ ...item, children: withoutDefaultItems(item.children) }));
}

export function Navbar() {
  return (
    <Suspense fallback={<NavbarContent productListing />}>
      <RoutedNavbar />
    </Suspense>
  );
}

function RoutedNavbar() {
  const pathname = usePathname();
  return <NavbarContent key={pathname} productListing />;
}

function NavbarContent({ overHero = false, productListing = false, showroomPage = false, useStorefrontFont = false }: {
  overHero?: boolean;
  productListing?: boolean;
  showroomPage?: boolean;
  useStorefrontFont?: boolean;
}) {
  const { openCart, count } = useCart();
  const designNav = overHero || productListing;
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [headerHidden, setHeaderHidden] = useState(false);
  const solidHeader = overHero && Boolean(activeMenu);
  const darkArtwork = productListing || solidHeader;
  const artworkTone = darkArtwork ? "brightness-0" : "";
  const iconHover = overHero && !solidHeader ? "hover:bg-white/10" : "hover:bg-[#f6f5f2]";
  const showroomIconClass = "size-[42px] rounded-md";
  const headerTone = overHero
    ? `absolute ${solidHeader ? "bg-white text-[#252522]" : "bg-transparent text-white"}`
    : showroomPage
      ? "sticky border-b border-[#ece4da] bg-[#fffcf8] text-[#241c16]"
      : `sticky border-b bg-white text-[#252522] ${productListing ? "border-[#e5e5ea]" : "border-[#e9e7e2]"}`;
  const [dynamicItems, setDynamicItems] = useState<PublicNavigationItem[] | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchProducts, setSearchProducts] = useState<CatalogProduct[]>();
  const [searchError, setSearchError] = useState(false);
  const root = useRef<HTMLElement>(null);
  const searchButton = useRef<HTMLButtonElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeItem = navigationItems.find((item) => item.id === activeMenu);
  const activeDynamicItem = dynamicItems?.find((item) => item.id === activeMenu);
  const desktopItems = dynamicItems ? dynamicItems.map(item => ({ id: item.id, label: item.label, href: navigationHref(item) })) : showroomPage
    ? navigationItems.filter(({ id }) => id !== "popular" && id !== "more")
    : navigationItems;

  useEffect(() => {
    let previousY = window.scrollY;
    function onScroll() {
      const currentY = window.scrollY;
      if (currentY <= 75) setHeaderHidden(false);
      else if (currentY !== previousY) {
        setHeaderHidden(currentY > previousY);
      }
      previousY = currentY;
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/navigation", { cache: "no-store", signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error("Navigation unavailable");
      const body: unknown = await response.json();
      if (!body || typeof body !== "object" || !("items" in body) || !Array.isArray(body.items) || !body.items.every(item => isNavigationItem(item))) throw new Error("Invalid navigation");
      if (!controller.signal.aborted) setDynamicItems(withoutDefaultItems(body.items));
    }).catch(() => { /* Keep the existing navigation when the API is unavailable. */ });
    return () => controller.abort();
  }, []);
  const matches = (searchProducts ?? []).filter((product) =>
    `${product.name} ${product.category?.name ?? ""}`
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );

  useEffect(() => {
    if (!searchOpen || searchProducts) return;
    const controller = new AbortController();
    setSearchError(false);
    void fetch("/api/products", { signal: controller.signal }).then(async (response) => {
      if (!response.ok) throw new Error("Catalog unavailable");
      const data: CatalogProduct[] = await response.json();
      if (!controller.signal.aborted) setSearchProducts(data);
    }).catch(() => {
      if (!controller.signal.aborted) setSearchError(true);
    });
    return () => controller.abort();
  }, [searchOpen, searchProducts]);

  function cancelClose() {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  }

  function closeNavigation() {
    cancelClose();
    setActiveMenu(null);
    setMobileMenuOpen(false);
    setSearchOpen(false);
  }

  function openMenu(id: string) {
    cancelClose();
    setActiveMenu(id);
    setSearchOpen(false);
  }

  useEffect(() => {
    function onOutsidePointer(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !root.current?.contains(event.target)
      ) {
        setActiveMenu(null);
        setMobileMenuOpen(false);
        setSearchOpen(false);
      }
    }
    function onResize() {
      setActiveMenu(null);
      setMobileMenuOpen(false);
    }
    document.addEventListener("pointerdown", onOutsidePointer);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("pointerdown", onOutsidePointer);
      window.removeEventListener("resize", onResize);
      if (closeTimer.current) clearTimeout(closeTimer.current);
    };
  }, []);

  return (
    <header
      ref={root}
      className={`inset-x-0 top-0 z-50 transition-transform duration-300 motion-reduce:transition-none ${headerHidden && !activeMenu && !mobileMenuOpen && !searchOpen ? "-translate-y-full focus-within:translate-y-0" : "translate-y-0"} ${designNav || showroomPage || useStorefrontFont ? `${homePageFont.className} [font-variation-settings:'opsz'_14]` : siteFont.className} ${headerTone}`}
      onPointerEnter={cancelClose}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse")
          closeTimer.current = setTimeout(() => setActiveMenu(null), 180);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          closeNavigation();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          const restoreId = activeMenu
            ? `navigation-${activeMenu}`
            : mobileMenuOpen
              ? "mobile-menu-trigger"
              : null;
          closeNavigation();
          if (restoreId) document.getElementById(restoreId)?.focus();
          else if (showroomPage && searchOpen) searchButton.current?.focus();
        }
      }}
    >
      <div className={`relative z-10 mx-auto flex items-center ${showroomPage
        ? "h-[74px] w-[calc(100%_-_32px)] max-w-[1456px] min-[701px]:w-[calc(100%_-_64px)] xl:w-[calc(100%_-_144px)]"
        : `px-5 ${designNav ? `${productListing ? "h-[75px]" : "h-[76px]"} max-w-[1440px]` : "h-16 max-w-[1600px] lg:px-8"}`}`}>
        <Link
          href={overHero ? "/#home" : "/"}
          aria-label="Nestt home"
          onClick={closeNavigation}
          className={`relative block shrink-0 cursor-pointer overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f15a22] ${showroomPage ? "h-[26px] w-[98px] sm:h-[31px] sm:w-[115px]" : "h-[29px] w-[110px] sm:h-9 sm:w-[136px]"}`}
        >
          <Image src="/assets/figma-home/hero-logo.png" alt="" width={171} height={171} preload
            className={showroomPage ? "absolute left-[-12.17%] top-[-182%] h-[464%] w-[125%] max-w-none" : designNav ? "absolute left-[-12.52%] top-[-186.36%] h-[472.87%] w-[125.15%] max-w-none" : "h-full w-full object-cover"} />
        </Link>

        <div
          id={showroomPage ? "storefront-search" : undefined}
          className={showroomPage
            ? `absolute right-0 top-full z-20 ${searchOpen ? "block" : "hidden"}`
            : "relative ml-[31px] mr-auto hidden shrink-0 sm:block"}
        >
          <form
            role="search"
            onSubmit={(event) => {
              event.preventDefault();
              setSearchOpen(true);
              setActiveMenu(null);
            }}
            className={`flex items-center border ${showroomPage
              ? "h-12 w-[min(350px,calc(100vw_-_32px))] rounded-t-lg border-[#e9dfd2] bg-white focus-within:border-[#9e3519]"
              : `w-[138px] ${designNav ? "h-[46px] gap-2.5 px-2.5" : "h-9 border-[#e9e7e2] bg-[#f8f7f5] focus-within:border-[#aaa69f] min-[1500px]:w-[180px]"} ${overHero && !solidHeader ? "border-white/10 focus-within:border-white/40" : darkArtwork ? "border-[#e5e5ea] focus-within:border-[#aaa69f]" : ""}`}`}
          >
            {designNav ? <span className="grid size-6 shrink-0 place-items-center"><HomePageDesignIcon name="search" className={darkArtwork ? "opacity-65 brightness-0" : ""} /></span> : <HomePageSearchIcon className="ml-3 size-[18px] shrink-0 text-[#85817a]" />}
            <input
              ref={searchInput}
              type="search"
              aria-label="Search furniture"
              placeholder="Search"
              autoComplete="off"
              value={query}
              onFocus={() => {
                setSearchOpen(true);
                setActiveMenu(null);
              }}
              onChange={(event) => {
                setQuery(event.target.value);
                setSearchOpen(true);
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") setSearchOpen(false);
              }}
              className={`min-w-0 flex-1 bg-transparent leading-6 outline-none ${designNav ? "text-base font-medium" : "px-2 text-sm"} ${overHero && !solidHeader ? "placeholder:text-white/60" : "placeholder:text-[#8d8982]"}`}
            />
          </form>
          {searchOpen && (
            <div className={`absolute left-0 border border-[#e9e7e2] bg-white p-4 text-[#252522] shadow-xl ${showroomPage ? "top-full w-full rounded-b-lg" : "top-[calc(100%+18px)] w-[min(350px,80vw)]"}`}>
              <div className="mb-3 flex items-center justify-between gap-4">
                <p className="text-xs text-[#85817a]">
                  {query ? `Results for “${query}”` : "Furniture suggestions"}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    if (showroomPage) searchButton.current?.focus();
                  }}
                  aria-label="Close search results"
                  className="flex size-8 cursor-pointer items-center justify-center text-xl hover:bg-[#f6f5f2]"
                >
                  ×
                </button>
              </div>
              <ul>
                {matches.length ? (
                  matches.slice(0, 5).map((product) => (
                    <li key={product.id}>
                      <Link
                        href={`/products/${encodeURIComponent(product.slug)}`}
                        prefetch={false}
                        onClick={closeNavigation}
                        className="block cursor-pointer px-2 py-3 text-sm hover:bg-[#f6f5f2] focus-visible:outline-2 focus-visible:outline-[#f4131b]"
                      >
                        {product.name}
                        <span className="mt-1 block text-xs text-[#85817a]">
                          {product.category?.name}
                        </span>
                      </Link>
                    </li>
                  ))
                ) : (
                  <li className="py-3 text-sm text-[#85817a]">
                    {searchError ? "Furniture search is unavailable." : searchProducts ? "No furniture found. Try “bed” or “chair”." : "Loading furniture…"}
                  </li>
                )}
              </ul>
            </div>
          )}
        </div>

        <nav
          aria-label="Main navigation"
          className={`hidden h-full items-center ${showroomPage ? "absolute left-1/2 -translate-x-1/2 gap-9 xl:flex" : designNav ? "absolute left-1/2 -translate-x-1/2 xl:flex" : "mx-auto gap-5 xl:flex min-[1400px]:gap-7"}`}
        >
          {desktopItems.map((item) => !dynamicItems && (showroomPage || item.id === "showrooms") ? (
            <Link
              key={item.id}
              id={`navigation-${item.id}`}
              href={item.href}
              onClick={closeNavigation}
              onPointerEnter={(event) => {
                if (!showroomPage && event.pointerType === "mouse") openMenu(item.id);
              }}
              aria-current={showroomPage && item.id === "showrooms" ? "page" : undefined}
              className={`relative inline-flex h-full items-center whitespace-nowrap font-medium focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#f15a22] ${showroomPage
                ? "text-[15px] font-[550] text-[#473b31] hover:text-[#9e3519] aria-[current=page]:border-b-2 aria-[current=page]:border-[#9e3519] aria-[current=page]:font-[750] aria-[current=page]:text-[#9e3519]"
                : `${designNav ? "px-4 pb-[5px] text-base leading-6" : "gap-1.5 text-base"} hover:text-[#f15a22] ${activeMenu === item.id ? "text-[#f15a22]" : ""}`}`}
            >
              {item.label}
              {!showroomPage && !designNav && <HomePageChevronDownIcon className="size-3" />}
            </Link>
          ) : (
            <button
              key={item.id}
              id={`navigation-${item.id}`}
              type="button"
              aria-expanded={activeMenu === item.id}
              aria-controls={`mega-menu-${item.id}`}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") openMenu(item.id);
              }}
              onClick={() => activeMenu === item.id ? setActiveMenu(null) : openMenu(item.id)}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  openMenu(item.id);
                  requestAnimationFrame(() =>
                    document
                      .querySelector<HTMLAnchorElement>(
                        `#mega-menu-${item.id} a`,
                      )
                      ?.focus(),
                  );
                }
              }}
              className={`relative inline-flex h-full cursor-pointer items-center whitespace-nowrap font-medium transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-[#f15a22] after:transition-transform hover:text-[#f15a22] focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#f15a22] ${designNav ? "px-4 pb-[5px] text-base leading-6" : "gap-1.5 text-base"} ${activeMenu === item.id ? "text-[#f15a22] after:scale-x-100" : "after:scale-x-0"}`}
            >
              {item.label}
              {designNav ? item.id === "more" && <span className="grid size-[14px] place-items-center"><HomePageDesignIcon name="chevron-down" className={`${artworkTone} ${activeMenu === item.id ? "rotate-180" : ""}`} /></span> : <HomePageChevronDownIcon className={`size-3 transition-transform ${activeMenu === item.id ? "rotate-180" : ""}`} />}
            </button>
          ))}
        </nav>

        <div className={`ml-auto flex shrink-0 items-center ${showroomPage ? "gap-[5px]" : designNav ? "gap-0" : "gap-0.5"}`}>
          {showroomPage && (
            <button
              ref={searchButton}
              type="button"
              aria-label="Search furniture"
              aria-expanded={searchOpen}
              aria-controls="storefront-search"
              className={`grid place-items-center focus-visible:outline-2 focus-visible:outline-[#f15a22] ${showroomIconClass} ${iconHover}`}
              onClick={() => {
                closeNavigation();
                if (!searchOpen) {
                  setSearchOpen(true);
                  requestAnimationFrame(() => searchInput.current?.focus());
                }
              }}
            >
              <HomePageSearchIcon className="size-[21px]" />
            </button>
          )}
          {!showroomPage && <Link
            href="/ar"
            onClick={closeNavigation}
            aria-label="Explore augmented reality furniture"
            className={`hidden cursor-pointer items-center justify-center focus-visible:outline-2 focus-visible:outline-[#f15a22] sm:flex ${designNav ? "size-11" : "size-9"} ${iconHover}`}
          >
            {designNav ? <HomePageDesignIcon name="ar-white" className={`size-6 ${artworkTone}`} /> : <ArIcon className="size-6" />}
          </Link>}
          <button
            type="button"
            onClick={() => {
              closeNavigation();
              openCart();
            }}
            aria-label="Open shopping bag"
            className={`relative flex cursor-pointer items-center justify-center focus-visible:outline-2 focus-visible:outline-[#f15a22] ${showroomPage ? `order-2 ${showroomIconClass}` : designNav ? "size-11" : "size-9"} ${iconHover}`}
          >
            {showroomPage ? <HomePageDesignIcon name="cart" className="size-6 brightness-0" /> : designNav ? <HomePageDesignIcon name="cart" className={`size-6 ${artworkTone}`} /> : <HomePageBagIcon className="size-6" />}
            {count > 0 && <span className="absolute ml-6 mt-[-23px] flex size-[16px] items-center justify-center rounded-full bg-[#f15a22] text-[9px] font-semibold text-white">{count > 9 ? "9+" : count}</span>}
          </button>
          <Link
            href="/account"
            onClick={closeNavigation}
            aria-label="Open your account dashboard"
            className={`hidden cursor-pointer items-center justify-center focus-visible:outline-2 focus-visible:outline-[#f15a22] xl:flex ${showroomPage ? `order-1 ${showroomIconClass}` : designNav ? "h-11 w-[34px] pl-2.5" : "size-9"} ${iconHover}`}
          >
            {showroomPage ? <HomePageDesignIcon name="account" className="size-6 brightness-0" /> : designNav ? <HomePageDesignIcon name="account" className={`size-6 ${artworkTone}`} /> : <HomePageUserIcon className="size-6" />}
          </Link>
          <button
            id="mobile-menu-trigger"
            type="button"
            aria-label={mobileMenuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
            onClick={() => {
              cancelClose();
              setMobileMenuOpen(!mobileMenuOpen);
              setSearchOpen(false);
              setActiveMenu(null);
            }}
            className={`flex size-10 cursor-pointer items-center justify-center focus-visible:outline-2 focus-visible:outline-[#f15a22] ${showroomPage ? "order-3 xl:hidden" : designNav ? "xl:hidden" : "xl:hidden"} ${iconHover}`}
          >
            {mobileMenuOpen ? (
              <span className="text-3xl">×</span>
            ) : (
              <HomePageMenuIcon className="size-6" />
            )}
          </button>
        </div>
      </div>

      {activeDynamicItem && <DynamicMegaMenu item={activeDynamicItem} onNavigate={closeNavigation} />}
      {!dynamicItems && activeItem && (
        <MegaMenu
          key={activeItem.id}
          item={activeItem}
          onNavigate={closeNavigation}
        />
      )}
      {mobileMenuOpen && (dynamicItems ? <DynamicMobileMenu items={dynamicItems} onNavigate={closeNavigation} /> : <MobileMenu onNavigate={closeNavigation} />)}

      {(activeMenu || (mobileMenuOpen && !dynamicItems)) && (
        <div
          aria-hidden="true"
          onPointerDown={closeNavigation}
          onPointerEnter={(event) => {
            if (event.pointerType === "mouse" && !mobileMenuOpen)
              setActiveMenu(null);
          }}
          className={`fixed inset-x-0 bottom-0 -z-10 bg-black/20 ${showroomPage ? "top-[74px]" : designNav ? productListing ? "top-[75px]" : "top-[76px]" : "top-16"} ${mobileMenuOpen ? "xl:hidden" : "hidden xl:block"}`}
        />
      )}
    </header>
  );
}
