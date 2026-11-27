"use client";

import { useEffect, useState } from "react";
import { HomePageDesignIcon } from "./nestt-furniture-home-page-icons";

const promoCode = "NESTT2025";
const clockUnits = [
  { label: "DAYS", width: "min-w-[51.28px]" },
  { label: "HOURS", width: "min-w-[60.14px]" },
  { label: "MINS", width: "min-w-[49.76px]" },
];

export function HomePagePromotionDetails({ endAt, designPreview }: { endAt?: string; designPreview: boolean }) {
  const [copyStatus, setCopyStatus] = useState("");
  const [remaining, setRemaining] = useState<number>();
  const end = endAt && !designPreview ? Date.parse(endAt) : NaN;

  useEffect(() => {
    if (!Number.isFinite(end)) return;
    const update = () => setRemaining(Math.max(0, Math.ceil((end - Date.now()) / 60000)));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [end]);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(promoCode);
      setCopyStatus("Copied");
    } catch {
      setCopyStatus("Select the promo code to copy it.");
    }
  }

  const units = designPreview ? ["04", "18", "42"] : remaining === undefined ? ["–", "–", "–"] : [
    Math.floor(remaining / 1440), Math.floor(remaining / 60) % 24, remaining % 60,
  ].map((value) => String(value).padStart(2, "0"));

  return (
    <div className="flex flex-wrap items-center gap-4 pt-2">
      <div className="relative w-[252.6px] max-w-full">
        <button type="button" onClick={copyCode}
          className="inline-flex h-[52px] w-full cursor-pointer items-center justify-center gap-2 border border-white/15 bg-black/10 px-3 hover:bg-white/5 sm:px-[23px]">
          <span className="text-[10px] leading-[15px] tracking-[0.5px] text-white/70">PROMO CODE:</span>
          <strong className="text-base font-extrabold leading-6 tracking-[1.6px] text-[#f15a22]">{promoCode}</strong>
          <HomePageDesignIcon name="copy" />
        </button>
        <span role="status" className="absolute left-0 top-full mt-1 text-[11px] text-white/80">{copyStatus}</span>
      </div>
      <div className="flex items-center gap-2" aria-label={designPreview || remaining !== undefined ? "Time remaining in offer" : "Offer end date unavailable"}>
        {clockUnits.map(({ label, width }, index) => (
          <div className="flex items-center gap-2" key={label}>
            {index > 0 && <span aria-hidden="true" className="w-[5px] text-center text-base font-bold">:</span>}
            <div className={`flex h-[52px] flex-col items-center justify-center rounded border border-white/10 bg-black/60 px-3 text-center ${width}`}>
              <p className="text-base font-bold leading-6 tabular-nums">{units[index]}</p>
              <p className="text-[9px] leading-[13.5px] text-white/80">{label}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
