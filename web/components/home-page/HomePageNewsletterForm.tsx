"use client";

import { useId, useState, type FormEvent } from "react";
import { HomePageDesignIcon } from "./nestt-furniture-home-page-icons";

export function HomePageNewsletterForm({ footer = false }: { footer?: boolean }) {
  const inputId = useId();
  const [mode, setMode] = useState<"email" | "sms">("email");
  const [status, setStatus] = useState("");
  const email = mode === "email";

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("Subscriptions are currently unavailable.");
  }

  return (
    <div className={footer ? "w-full" : "flex w-full flex-col items-center gap-5"}>
      {!footer && (
        <div role="group" aria-label="Subscription method" className="inline-flex border border-[#e5e5ea] bg-white/60 p-[3px]">
          {(["email", "sms"] as const).map((method) => (
            <button key={method} type="button" aria-pressed={mode === method}
              className="cursor-pointer px-4 py-1.5 text-xs font-semibold leading-4 text-[#727272] aria-pressed:bg-[#2d2d2d] aria-pressed:font-bold aria-pressed:text-white aria-pressed:shadow-sm"
              onClick={() => { setMode(method); setStatus(""); }}>
              {method === "email" ? "Email Address" : "Mobile SMS"}
            </button>
          ))}
        </div>
      )}
      <form onSubmit={submit} className={footer ? "grid gap-2" : "flex w-full max-w-[339px] gap-2"}>
        <div className={footer ? "flex h-9 border border-white/15 bg-black/10 px-3" : "flex h-9 min-w-0 flex-1 items-center gap-2 border border-[#e5e5ea] bg-white px-2 focus-within:border-[#727272] sm:flex-none sm:w-[205px]"}>
          {!footer && (
            <span className="grid size-[18px] shrink-0 place-items-center">
              <HomePageDesignIcon name={email ? "newsletter-email" : "phone"} className="grayscale" />
            </span>
          )}
          <label className="sr-only" htmlFor={inputId}>{email ? "Email address" : "Mobile phone number"}</label>
          <input id={inputId} key={mode} type={email ? "email" : "tel"} autoComplete={email ? "email" : "tel"} required
            placeholder={footer ? "Enter email" : email ? "Enter your email address" : "Enter your mobile number"}
            className={footer ? "min-w-0 flex-1 text-sm text-white placeholder:text-white/40" : "min-w-0 flex-1 text-sm text-[#191919] outline-none placeholder:text-[#727272]"} />
        </div>
        <button type="submit" className="h-9 shrink-0 cursor-pointer bg-[#f15a22] px-4 text-base font-semibold leading-6 text-white hover:bg-[#d74a15] sm:min-w-[126px]">
          Subscribe
        </button>
      </form>
      {status && <p role="status" className={footer ? "mt-2 text-sm text-white/80" : "text-xs text-[#575757]"}>{status}</p>}
    </div>
  );
}
