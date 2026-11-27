"use client";

import Link from "next/link";
import { useDeferredValue, useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { money } from "@/lib/account/data";
import type { ArAsset } from "@/lib/ar-assets";
import { roomItemLimit, type RoomDesign } from "@/lib/ar-room-design";
import { findRoomFits, type RoomFit, type RoomFitPreferences } from "@/lib/room-fit";

const fieldClass = "mt-1 min-h-11 w-full border border-[#ded9d0] px-3 text-base text-[#28251f] outline-none focus:border-[#f15a22]";

export function RoomFitPanel({ design, assets, roomOptions, ready, refresh, onPlace }: {
  design: RoomDesign;
  assets: Map<string, ArAsset>;
  roomOptions: { id: string; name: string }[];
  ready: boolean;
  refresh: (signal: AbortSignal) => Promise<void>;
  onPlace: (fit: RoomFit) => void;
}) {
  const [roomOptionId, setRoomOptionId] = useState("");
  const roomFieldId = useId();
  const [budget, setBudget] = useState("");
  const [ceiling, setCeiling] = useState("");
  const [clearance, setClearance] = useState("30");
  const [preferences, setPreferences] = useState<RoomFitPreferences | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const request = useRef<AbortController | null>(null);
  const deferred = useDeferredValue(design);

  useEffect(() => () => request.current?.abort(), []);
  const result = useMemo(() => preferences ? findRoomFits(deferred, assets, preferences) : null,
    [assets, deferred, preferences]);
  const limitReached = design.items.length >= roomItemLimit;

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (request.current || !ready || !roomOptions.some(({ id }) => id === roomOptionId)) return;
    const budgetAmount = budget === "" ? null : Number(budget);
    const ceilingHeight = Number(ceiling);
    const floorClearance = Number(clearance);
    if ((budgetAmount !== null && (!Number.isFinite(budgetAmount) || budgetAmount <= 0)) ||
      !Number.isFinite(ceilingHeight) || ceilingHeight < 0.5 || ceilingHeight > 20 ||
      clearance === "" || !Number.isFinite(floorClearance) || floorClearance < 0 || floorClearance > 150) return;

    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    setPreferences(null);
    setError("");
    try {
      await refresh(controller.signal);
      if (!controller.signal.aborted) {
        setPreferences({ roomOptionId, budget: budgetAmount, ceiling: ceilingHeight, clearance: floorClearance / 100 });
      }
    } catch {
      if (!controller.signal.aborted) setError("The furniture catalog is unavailable. Try again.");
    } finally {
      if (request.current === controller) {
        request.current = null;
        setPending(false);
      }
    }
  }

  return (
    <section id="room-fit" aria-labelledby="room-fit-title" className="mt-6 scroll-mt-6 border border-[#e3dfd7] bg-white p-4 sm:p-5">
      <h2 id="room-fit-title" className="text-xl font-semibold">Find furniture that fits</h2>
      <p className="mt-2 text-sm text-[#706c64]">Suggestions use your room dimensions and furniture already in the room. Check doorways and delivery access separately.</p>
      {roomOptions.length ? <form className="mt-4" onSubmit={search} onChange={() => { setPreferences(null); setError(""); }}>
        <fieldset disabled={pending || !ready} className="grid min-w-0 items-end gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="text-sm text-[#6d685f]">
            <label htmlFor={roomFieldId}>Room type</label>
            <select id={roomFieldId} className={fieldClass} value={roomOptionId} onChange={(event) => setRoomOptionId(event.target.value)} required>
              <option value="">Select a room type</option>
              {roomOptions.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </select>
          </div>
          <label className="text-sm text-[#6d685f]">Budget per item (৳)
            <input className={fieldClass} type="number" min="0.01" step="0.01" placeholder="Optional"
              value={budget} onChange={(event) => setBudget(event.target.value)} />
          </label>
          <label className="text-sm text-[#6d685f]">Ceiling height (m)
            <input className={fieldClass} type="number" min="0.5" max="20" step="0.01" placeholder="e.g. 2.8"
              value={ceiling} onChange={(event) => setCeiling(event.target.value)} required />
          </label>
          <label className="text-sm text-[#6d685f]">Floor clearance (cm)
            <input className={fieldClass} type="number" min="0" max="150" step="1"
              value={clearance} onChange={(event) => setClearance(event.target.value)} required />
          </label>
          <button type="submit" className="min-h-11 bg-[#f15a22] px-4 text-sm font-semibold text-white hover:bg-[#d74a15] disabled:opacity-50">
            {pending ? "Checking fit…" : "Find furniture"}
          </button>
        </fieldset>
      </form> : <p className="mt-3 text-sm text-[#706c64]" role="status">Room type suggestions are unavailable. You can still arrange furniture manually.</p>}
      {error && <p className="mt-4 text-sm text-[#9d3b23]" role="alert">{error}</p>}
      {result && (
        <div className="mt-4">
          {result.unknownItems.length > 0 ? <p className="text-sm text-[#9d3b23]" role="status">
            Fit cannot be checked while these items lack verified measurements: {[...new Set(result.unknownItems)].join(", ")}.
          </p> : !result.fits.length ? <p className="text-sm text-[#706c64]" role="status">
            No available furniture matches these filters and fits the current layout.
          </p> : <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {result.fits.map((fit) => {
              const { asset, placement } = fit;
              const [width, height, depth] = asset.dimensionsMm;
              return <li key={asset.slug} className="flex min-w-0 flex-col gap-3 border border-[#ebe7df] p-3">
                <div className="flex gap-3">
                  {asset.image && <img src={asset.image} alt="" loading="lazy" className="h-16 w-16 shrink-0 object-cover" />}
                  <div className="min-w-0 text-sm">
                    <Link className="font-semibold wrap-anywhere hover:underline"
                      href={`/products/${encodeURIComponent(asset.productSlug)}?variant=${encodeURIComponent(asset.variantId)}`}>
                      {asset.name}
                    </Link>
                    <p className="mt-1 font-medium">{money(asset.price)}</p>
                    <p className="text-xs text-[#706c64]">{width} × {depth} × {height} mm{placement.rotation ? " · 90° placement" : ""}</p>
                  </div>
                </div>
                <button type="button" className="mt-auto min-h-11 border border-[#f15a22] px-3 text-sm font-semibold text-[#a93917] hover:bg-[#fff6f0] disabled:opacity-50"
                  disabled={!ready || limitReached || deferred !== design} onClick={() => onPlace(fit)}>
                  Place in room
                </button>
              </li>;
            })}
          </ul>}
          {limitReached && <p className="mt-3 text-sm text-[#706c64]" role="status">Remove an item before placing more furniture.</p>}
        </div>
      )}
    </section>
  );
}
