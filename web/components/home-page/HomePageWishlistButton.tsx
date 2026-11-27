"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AccountApiError, accountApi } from "@/lib/account/api";
import { HomePageDesignIcon } from "./nestt-furniture-home-page-icons";

let wishlist: ReturnType<typeof accountApi.wishlist> | undefined;

export function HomePageWishlistButton({ variantId, productName }: { variantId: string; productName: string }) {
  const router = useRouter();
  const pending = useRef(false);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(true);
  const [status, setStatus] = useState("");

  useEffect(() => {
    let active = true;
    const request = wishlist ??= accountApi.wishlist();
    void request.then((items) => { if (active) setSaved(items.some((item) => item.variantId === variantId)); })
      .catch(() => {})
      .finally(() => {
        if (active) setBusy(false);
        if (wishlist === request) wishlist = undefined;
      });
    return () => { active = false; };
  }, [variantId]);

  async function toggle() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setStatus("");
    try {
      if (saved) await accountApi.removeWish(variantId);
      else await accountApi.saveWish(variantId);
      setSaved(!saved);
    } catch (error) {
      if (error instanceof AccountApiError && error.status === 401) router.push("/account/wishlist");
      else setStatus("Could not update your wishlist. Try again.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" aria-label={`${saved ? "Remove" : "Save"} ${productName} ${saved ? "from" : "to"} wishlist`}
        aria-pressed={saved} disabled={busy} onClick={toggle}
        className="absolute right-2.5 top-2.5 grid size-8 place-items-center rounded-full bg-white/90 shadow-md enabled:cursor-pointer enabled:hover:bg-white aria-pressed:bg-[#ffe6dc]">
        <HomePageDesignIcon name="heart" />
      </button>
      {status && <p role="status" className="absolute right-2.5 top-12 max-w-[160px] bg-white px-2 py-1 text-xs text-[#a04433] shadow-md">{status}</p>}
    </>
  );
}
