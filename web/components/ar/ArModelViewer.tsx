"use client";

import { createElement, useEffect, useRef, useState, type ReactNode } from "react";
import type { ArAsset } from "@/lib/ar-assets";
import { getArAssetUrl } from "@/lib/ar-assets";

type ModelViewerElement = HTMLElement & {
  canActivateAR: boolean;
  activateAR(): Promise<void>;
};
export type ArFailure = "unsupported" | "load";

function useModelViewer() {
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    let active = true;
    void import("@google/model-viewer")
      .then(() => {
        if (active) setStatus("ready");
      })
      .catch(() => {
        if (active) setStatus("failed");
      });

    return () => {
      active = false;
    };
  }, []);

  return status;
}

export function ArModelViewer({ asset }: { asset: ArAsset }) {
  const [failure, setFailure] = useState<ArFailure | null>(null);
  if (asset.placement === "ceiling" || failure) {
    return <div role="status" className="grid min-h-[360px] place-content-center gap-4 bg-[#f4f1eb] p-8 text-center text-sm">
      <p>{failure === "load" ? "The AR model could not be loaded. Check your connection and try again." : "AR is not supported on this device."}</p>
      {failure === "load" && <button type="button" className="underline" onClick={() => setFailure(null)}>Try again</button>}
    </div>;
  }
  return <div className="grid min-h-[360px] place-items-center bg-[#f4f1eb]">
    <ProductRoomButton src={getArAssetUrl(asset)} iosSrc={asset.usdzUrl}
      placement={asset.placement} onUnavailable={setFailure}
      className="bg-[#f15a22] px-5 py-3 font-semibold text-white">Place in your room</ProductRoomButton>
  </div>;
}

export function ProductRoomButton({ src, iosSrc, placement = "floor", className, onUnavailable, children }: {
  src: string;
  iosSrc?: string;
  placement?: "floor" | "wall";
  className: string;
  onUnavailable: (reason: ArFailure) => void;
  children: ReactNode;
}) {
  const status = useModelViewer();
  const viewerRef = useRef<ModelViewerElement>(null);
  const attempted = useRef(false);
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;

    function showFallback() {
      if (!attempted.current) return;
      attempted.current = false;
      setOpening(false);
      onUnavailable("load");
    }

    function handleARStatus(event: Event) {
      if ((event as CustomEvent<{ status: string }>).detail.status === "failed") showFallback();
    }

    viewer.addEventListener("ar-status", handleARStatus);
    viewer.addEventListener("error", showFallback);
    return () => {
      viewer.removeEventListener("ar-status", handleARStatus);
      viewer.removeEventListener("error", showFallback);
    };
  }, [status, onUnavailable]);

  function openRoom() {
    const viewer = viewerRef.current;
    if (!viewer?.canActivateAR) {
      onUnavailable(status === "failed" ? "load" : "unsupported");
      return;
    }

    setOpening(true);
    attempted.current = true;
    // Native viewers require activation within the original tap handler.
    void viewer.activateAR().catch(() => { attempted.current = false; onUnavailable("load"); }).finally(() => setOpening(false));
  }

  return (
    <>
      <button type="button" onClick={openRoom} disabled={status === "loading" || opening}
        aria-busy={opening} className={className}>
        {opening ? "Opening AR…" : children}
      </button>
      {status === "ready" && createElement("model-viewer", {
        ref: viewerRef,
        hidden: true,
        style: { display: "none" },
        src,
        "ios-src": placement === "floor" ? iosSrc : undefined,
        ar: true,
        "ar-modes": placement === "wall" ? "scene-viewer" : "scene-viewer quick-look",
        "ar-scale": "fixed",
        "ar-placement": placement,
        loading: "lazy",
        reveal: "manual",
      })}
    </>
  );
}

export function ProductModelViewer({ src, iosSrc, name, allowAR, placement = "floor", fillContainer = false }: {
  src: string; iosSrc?: string; name: string; allowAR: boolean; placement?: "floor" | "wall"; fillContainer?: boolean;
}) {
  const status = useModelViewer();
  const viewerRef = useRef<ModelViewerElement>(null);
  const [arFailed, setArFailed] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [slow, setSlow] = useState(false);
  const [modelLoaded, setModelLoaded] = useState(false);
  const containerClass = `h-full bg-[#f4f1eb] ${fillContainer ? "min-h-0" : "min-h-[360px]"}`;

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;

    const handleModelError = () => setLoadError(true);
    const handleLoad = () => setModelLoaded(true);
    const handleArStatus = (event: Event) => {
      setArFailed((event as CustomEvent<{ status: string }>).detail.status === "failed");
    };
    viewer.addEventListener("ar-status", handleArStatus);
    viewer.addEventListener("error", handleModelError);
    viewer.addEventListener("load", handleLoad);

    return () => {
      viewer.removeEventListener("ar-status", handleArStatus);
      viewer.removeEventListener("error", handleModelError);
      viewer.removeEventListener("load", handleLoad);
    };
  }, [status, retry, src]);

  useEffect(() => {
    setLoadError(false);
    setSlow(false);
    setModelLoaded(false);
    const timer = window.setTimeout(() => setSlow(true), 8000);
    return () => window.clearTimeout(timer);
  }, [src, retry]);

  if (status === "failed" || loadError) {
    return <div role="alert" className={`${containerClass} grid place-content-center gap-3 p-8 text-center text-sm text-[#655f55]`}><p>The 3D model could not be loaded. Check your connection and try again.</p><button type="button" className="underline" onClick={() => { if (status === "failed") window.location.reload(); else { setLoadError(false); setRetry((value) => value + 1); } }}>Try again</button></div>;
  }

  if (status === "loading") {
    return <div aria-live="polite" className={`${containerClass} grid place-items-center text-sm text-[#655f55]`}>Loading 3D model…</div>;
  }

  const viewer = createElement(
    "model-viewer",
    {
      ref: viewerRef,
      key: `${src}-${retry}`,
      src,
      alt: `${name} 3D model`,
      ...(allowAR ? {
        ar: true,
        "ios-src": placement === "floor" ? iosSrc : undefined,
        "ar-modes": placement === "wall" ? "webxr scene-viewer" : "webxr scene-viewer quick-look",
        "ar-scale": "fixed", "ar-placement": placement,
      } : {}),
      "camera-controls": "",
      "touch-action": "pan-y",
      "shadow-intensity": "1",
      "environment-image": "neutral",
      "interaction-prompt": "auto",
      loading: "eager",
      className: "cursor-grab active:cursor-grabbing",
      style: { display: "block", width: "100%", height: "100%", minHeight: fillContainer ? 0 : 360, backgroundColor: "#f4f1eb" },
    },
    allowAR ? createElement(
      "button",
      {
        slot: "ar-button",
        type: "button",
        className: "absolute bottom-5 left-1/2 min-h-11 -translate-x-1/2 cursor-pointer whitespace-nowrap bg-[#f15a22] px-5 py-3 text-sm font-semibold text-white shadow-lg hover:bg-[#d74a15] active:bg-[#ba4317] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#25231f]",
      },
      placement === "wall" ? "Place on your wall" : "Place in your room",
    ) : null,
  );

  return (
    <div className={`relative ${containerClass}`}>
      {viewer}
      {!modelLoaded && <p className="absolute left-3 top-3 rounded bg-white/85 px-2 py-1 text-xs" aria-live="polite">{slow ? "Still loading the model. Please check your connection." : "Loading model…"}</p>}
      <p aria-live="polite" className={`pointer-events-none absolute right-3 max-w-[calc(100%-1.5rem)] rounded bg-white/85 px-2 py-1 text-right text-xs text-[#655f55] ${allowAR ? "top-3" : "bottom-2"}`}>
        {arFailed ? "AR could not start. You can still rotate the 3D model." : "Drag or swipe to rotate the model."}
      </p>
    </div>
  );
}
