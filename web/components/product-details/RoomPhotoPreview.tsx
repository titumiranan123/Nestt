"use client";

import { createElement, useEffect, useRef, useState, type ChangeEvent, type PointerEvent } from "react";
import { Camera, ImagePlus, LockKeyhole, Move, RotateCcw, ScanLine } from "lucide-react";

export function RoomPhotoPreview({ modelUrl, name, productImage }: { modelUrl: string; name: string; productImage?: string }) {
  const [photo, setPhoto] = useState("");
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [position, setPosition] = useState({ x: 50, y: 55 });
  const [size, setSize] = useState(50);
  const [rotation, setRotation] = useState(35);
  const stage = useRef<HTMLDivElement>(null);
  const viewer = useRef<HTMLElement>(null);

  useEffect(() => {
    let active = true;
    void import("@google/model-viewer").then(() => { if (active) setReady(true); }).catch(() => { if (active) setError("The 3D viewer could not be loaded. Please refresh and try again."); });
    return () => { active = false; };
  }, []);
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo); }, [photo]);
  useEffect(() => {
    const element = viewer.current;
    if (!element) return;
    const fail = () => setError("The 3D model could not be loaded. Check your connection and try again.");
    element.addEventListener("error", fail);
    return () => element.removeEventListener("error", fail);
  }, [photo, ready, modelUrl]);

  function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) { setError("Please choose an image file."); return; }
    setError("");
    setPosition({ x: 50, y: 55 });
    setPhoto(URL.createObjectURL(file));
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    if (!event.currentTarget.hasPointerCapture(event.pointerId) || !stage.current) return;
    const bounds = stage.current.getBoundingClientRect();
    setPosition({ x: Math.max(0, Math.min(100, (event.clientX - bounds.left) / bounds.width * 100)), y: Math.max(0, Math.min(100, (event.clientY - bounds.top) / bounds.height * 100)) });
  }

  return <div className="space-y-5">
    {!photo ? <div className="grid gap-6 md:grid-cols-[0.95fr_1.05fr] md:gap-10">
      <div className="relative min-h-[200px] overflow-hidden bg-[#ede9e1] sm:min-h-[300px]">
        {productImage && <img src={productImage} alt="" className="absolute inset-0 size-full object-cover" />}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 to-transparent px-5 pb-5 pt-16 text-white"><p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/75">Your selected piece</p><p className="mt-1 text-base font-medium">{name}</p></div>
      </div>
      <div className="flex flex-col justify-center pb-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e95b28]">Photo preview</p>
        <h3 className="mt-3 font-serif text-[30px] leading-[1.1] text-[#26251f] sm:text-[36px]">Bring your room<br />into the picture.</h3>
        <p className="mt-4 text-sm leading-6 text-[#77736b]">Start with a photo of your space. Then move, rotate and resize your piece until it feels right.</p>
        <div className="mt-6 grid gap-2 sm:grid-cols-2">
          <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 bg-[#e95b28] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#ca481b] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#e95b28]"><ImagePlus size={17} /> Choose a photo<input className="sr-only" type="file" accept="image/*" onChange={choosePhoto} /></label>
          <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 border border-[#d5d0c6] px-4 py-3 text-sm font-semibold text-[#34312b] transition hover:bg-white focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#e95b28]"><Camera size={17} /> Take a photo<input className="sr-only" type="file" accept="image/*" capture="environment" onChange={choosePhoto} /></label>
        </div>
        <p className="mt-5 flex items-start gap-2 text-xs leading-5 text-[#928c81]"><LockKeyhole size={14} className="mt-0.5 shrink-0" /> Your photo stays on this device.</p>
      </div>
    </div> : <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#e95b28]">Your room preview</p><h3 className="mt-1 font-serif text-2xl text-[#26251f]">Make it feel like home.</h3></div><label className="cursor-pointer border border-[#d5d0c6] px-4 py-2 text-xs font-semibold text-[#45413a] hover:bg-white focus-within:outline-2 focus-within:outline-[#e95b28]">Change photo<input className="sr-only" type="file" accept="image/*" onChange={choosePhoto} /></label></div>}
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    {photo && <>
      <div ref={stage} className="relative mx-auto w-fit max-w-full overflow-hidden bg-[#eee] shadow-sm">
        <img src={photo} alt="Your room" className="block max-h-[55dvh] max-w-full" onError={() => setError("This photo could not be opened. Please choose another image.")} />
        {ready && <div aria-label="Drag to move the furniture" onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); }} onPointerMove={move} onPointerUp={(event) => event.currentTarget.releasePointerCapture(event.pointerId)}
          className="absolute cursor-move touch-none" style={{ left: `${position.x}%`, top: `${position.y}%`, width: `${size}%`, aspectRatio: "1", transform: "translate(-50%, -50%)" }}>
          {createElement("model-viewer", { ref: viewer, src: modelUrl, alt: `${name} 3D model`, "camera-orbit": `${rotation}deg 75deg auto`, "interaction-prompt": "none", "shadow-intensity": "0", style: { width: "100%", height: "100%", pointerEvents: "none", background: "transparent" } })}
        </div>}
      </div>
      <div className="grid gap-x-8 gap-y-5 border border-[#ebe7df] bg-white p-5 sm:grid-cols-2">
        <label className="text-xs font-semibold text-[#514d45]"><span className="flex items-center gap-2"><ScanLine size={15} /> Size</span><input aria-label="Furniture size" className="mt-3 w-full accent-[#e95b28]" type="range" min="15" max="100" value={size} onChange={(event) => setSize(Number(event.target.value))} /></label>
        <label className="text-xs font-semibold text-[#514d45]"><span className="flex items-center gap-2"><RotateCcw size={15} /> Rotate</span><input aria-label="Rotate furniture" className="mt-3 w-full accent-[#e95b28]" type="range" min="-180" max="180" value={rotation} onChange={(event) => setRotation(Number(event.target.value))} /></label>
        <label className="text-xs font-semibold text-[#514d45]"><span className="flex items-center gap-2"><Move size={15} /> Move left or right</span><input className="mt-3 w-full accent-[#e95b28]" type="range" min="0" max="100" value={position.x} onChange={(event) => setPosition((current) => ({ ...current, x: Number(event.target.value) }))} /></label>
        <label className="text-xs font-semibold text-[#514d45]"><span className="flex items-center gap-2"><Move size={15} /> Move up or down</span><input className="mt-3 w-full accent-[#e95b28]" type="range" min="0" max="100" value={position.y} onChange={(event) => setPosition((current) => ({ ...current, y: Number(event.target.value) }))} /></label>
      </div>
      <p className="text-xs text-[#666]">Drag the furniture to move it. Position and size are approximate; this preview does not measure your room.</p>
    </>}
  </div>;
}
