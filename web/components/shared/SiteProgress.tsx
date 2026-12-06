"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import "./site-progress.css";

let activeSignals = 0;

function ProgressController() {
  const pathname = usePathname();
  const route = `${pathname}?${useSearchParams().toString()}`;
  const previousRoute = useRef(route);
  const pending = useRef(0);
  const active = useRef(false);
  const finishTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const start = () => {
      if (finishTimer.current) clearTimeout(finishTimer.current);
      setProgress((current) => current <= 0 || current >= 100 ? 8 : current);
      active.current = true;
      setVisible(true);
    };
    const finish = () => {
      if (!active.current || pending.current) return;
      setProgress(100);
      finishTimer.current = setTimeout(() => { active.current = false; setVisible(false); }, 400);
    };
    const click = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest("a[href]") as HTMLAnchorElement | null;
      if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === "/account" || url.pathname.startsWith("/account/")) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      start();
    };
    const pop = () => { if (!window.location.pathname.startsWith("/account")) start(); };
    const loading = () => { pending.current += 1; start(); };
    const loaded = () => { pending.current = Math.max(0, pending.current - 1); finish(); };
    document.addEventListener("click", click);
    window.addEventListener("popstate", pop);
    window.addEventListener("nestt:route-loading", loading);
    window.addEventListener("nestt:route-loaded", loaded);
    pending.current = activeSignals;
    if (pending.current > 0) start();
    return () => {
      document.removeEventListener("click", click);
      window.removeEventListener("popstate", pop);
      window.removeEventListener("nestt:route-loading", loading);
      window.removeEventListener("nestt:route-loaded", loaded);
      if (finishTimer.current) clearTimeout(finishTimer.current);
    };
  }, []);

  useEffect(() => {
    if (route === previousRoute.current) return;
    previousRoute.current = route;
    if (!active.current) return;
    if (pathname === "/account" || pathname.startsWith("/account/")) {
      active.current = false; setVisible(false); return;
    }
    const timer = setTimeout(() => {
      if (pending.current || !active.current) return;
      setProgress(100);
      finishTimer.current = setTimeout(() => { active.current = false; setVisible(false); }, 400);
    }, 150);
    return () => clearTimeout(timer);
  }, [route, pathname]);

  useEffect(() => {
    if (!visible) return;
    const timer = setInterval(() => setProgress((current) => current >= 90 ? current : Math.min(90, current + (current < 50 ? 5 : current < 75 ? 2 : 1))), 250);
    return () => clearInterval(timer);
  }, [visible]);

  if (!visible) return null;
  return <div className="product-loading-progress" role="progressbar" aria-label="Loading page (estimated progress)" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
    <span className="product-loading-progress__track"><span className="product-loading-progress__bar" style={{ width: `${progress}%` }} /></span>
  </div>;
}

export function SiteProgress() {
  return <Suspense fallback={null}><ProgressController /></Suspense>;
}

export function SiteLoadingSignal() {
  useEffect(() => {
    activeSignals += 1;
    window.dispatchEvent(new Event("nestt:route-loading"));
    return () => { activeSignals = Math.max(0, activeSignals - 1); window.dispatchEvent(new Event("nestt:route-loaded")); };
  }, []);
  return null;
}
