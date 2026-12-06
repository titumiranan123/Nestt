"use client";
import { useEffect, useRef } from "react";
import "./trusted-companies.css";
const companies = [["Grameenphone", "demo/grameenphone"], ["Robi", "demo/robi"], ["Banglalink", "demo/banglalink"], ["Teletalk", "demo/teletalk"], ["bKash", "bkash"], ["Nagad", "demo/nagad"], ["BRAC Bank", "demo/brac-bank"], ["City Bank", "city-bank"], ["Dutch-Bangla Bank", "demo/dutch-bangla-bank"], ["Eastern Bank", "demo/eastern-bank"], ["Prime Bank", "demo/prime-bank"], ["Pubali Bank", "pubali-bank"], ["PRAN", "demo/pran"], ["Radhuni", "demo/radhuni"], ["Ispahani", "demo/ispahani"], ["Fresh", "demo/fresh"], ["ACI Pure", "demo/aci-pure"], ["Olympic", "demo/olympic"], ["Bombay Sweets", "demo/bombay-sweets"], ["Mojo", "demo/mojo"], ["Rupchanda", "demo/rupchanda"]];
export function TrustedCompanies() {
  const track = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const start = useRef({ x: 0, scroll: 0 });
  const interaction = useRef(0);
  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timer = window.setInterval(() => {
      const el = track.current;
      if (!el || reducedMotion.matches || dragging.current || Date.now() - interaction.current < 4000) return;
      el.scrollTo({ left: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 ? 0 : el.scrollLeft + 155, behavior: "smooth" });
    }, 2500);
    return () => window.clearInterval(timer);
  }, []);
  return <section className="trusted-companies" aria-labelledby="trusted-companies-title">
    <h2 id="trusted-companies-title">Who Trusts Us</h2>
    <p>Partnering with 24000+ forward-thinking companies to build better workspaces.</p>
    <div className="trusted-companies-track" ref={track} tabIndex={0} aria-label="Company logos; scroll to see more"
      onPointerDown={(e) => { interaction.current = Date.now(); if (e.pointerType !== "mouse" || e.button !== 0) return; dragging.current = true; start.current = { x: e.clientX, scroll: e.currentTarget.scrollLeft }; e.currentTarget.setPointerCapture(e.pointerId); e.currentTarget.classList.add("is-dragging"); }}
      onPointerMove={(e) => { if (dragging.current) e.currentTarget.scrollLeft = start.current.scroll - (e.clientX - start.current.x); }}
      onPointerUp={(e) => { dragging.current = false; interaction.current = Date.now(); e.currentTarget.classList.remove("is-dragging"); }}
      onPointerCancel={(e) => { dragging.current = false; interaction.current = Date.now(); e.currentTarget.classList.remove("is-dragging"); }}
      onWheel={() => { interaction.current = Date.now(); }} onKeyDown={() => { interaction.current = Date.now(); }}>
      {companies.map(([name, file]) => <div className="trusted-companies-logo" key={file}><img src={`/assets/trusted-companies/${file}.png`} alt={`${name} logo`} draggable={false} /></div>)}
    </div>
  </section>;
}
