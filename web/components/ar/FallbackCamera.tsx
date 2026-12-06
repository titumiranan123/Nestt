"use client";

import { useEffect, useRef, useState } from "react";
import type * as Three from "three";

type XR = {
  GlTextureRenderer: { pipelineModule(): unknown };
  Threejs: { pipelineModule(): unknown; xrScene(): { scene: Three.Scene; camera: Three.PerspectiveCamera; renderer: Three.WebGLRenderer } };
  XrController: { configure(config: object): void; pipelineModule(): unknown; updateCameraProjectionMatrix(config: object): void };
  addCameraPipelineModules(modules: unknown[]): void;
  run(config: object): void | Promise<void>;
  stop(): void;
};
type XrWindow = Window & { XR8?: XR; THREE?: typeof import("three") };
const engineUrl = "https://cdn.jsdelivr.net/npm/@8thwall/engine-binary@1.0.0/dist/xr.js";

function loadEngine(): Promise<XR> {
  const win = window as XrWindow;
  if (win.XR8) return Promise.resolve(win.XR8);
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = engineUrl;
    script.crossOrigin = "anonymous";
    script.dataset.preloadChunks = "slam";
    const timer = window.setTimeout(() => { cleanup(); reject(new Error("AR engine timed out.")); }, 30000);
    const cleanup = () => { window.clearTimeout(timer); window.removeEventListener("xrloaded", ready); };
    const ready = () => { cleanup(); win.XR8 ? resolve(win.XR8) : reject(new Error("AR engine unavailable.")); };
    script.onerror = () => { cleanup(); reject(new Error("AR engine could not load.")); };
    window.addEventListener("xrloaded", ready, { once: true });
    document.head.appendChild(script);
  });
}

export function FallbackCamera({ name, modelUrl }: { name: string; modelUrl: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const xrRef = useRef<XR | null>(null);
  const [status, setStatus] = useState("Tap Start camera and allow camera access.");
  const [running, setRunning] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => () => { try { xrRef.current?.stop(); } catch { /* already stopped */ } }, []);

  async function start() {
    if (busy || running || !canvasRef.current) return;
    setBusy(true);
    setStatus("Loading camera AR. This may take a moment.");
    try {
      const [THREE, { GLTFLoader }] = await Promise.all([import("three"), import("three/examples/jsm/loaders/GLTFLoader.js")]);
      (window as XrWindow).THREE = THREE;
      const xr = await loadEngine();
      const canvas = canvasRef.current;
      if (!canvas) throw new Error("Camera view unavailable.");
      xrRef.current = xr;
      xr.XrController.configure({ scale: "absolute", disableWorldTracking: false });
      const module = {
        name: "nestt-fallback-camera",
        onStart: () => {
          const { scene, camera } = xr.Threejs.xrScene();
          scene.add(new THREE.HemisphereLight(0xffffff, 0x777777, 2));
          const model = new THREE.Group();
          scene.add(model);
          const ray = new THREE.Raycaster();
          const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
          let ready = false;
          new GLTFLoader().load(modelUrl, (gltf) => {
            const box = new THREE.Box3().setFromObject(gltf.scene);
            gltf.scene.position.y -= box.min.y;
            model.add(gltf.scene);
            model.visible = false;
            ready = true;
            setStatus("Move your phone slowly, then tap the floor to place the furniture.");
          }, undefined, () => setStatus("The furniture model could not be loaded. Check your connection."));
          camera.position.set(0, 1.5, 0);
          xr.XrController.updateCameraProjectionMatrix({ origin: camera.position, facing: camera.quaternion });
          canvas.addEventListener("pointerup", (event) => {
            if (!ready) return;
            const rect = canvas.getBoundingClientRect();
            ray.setFromCamera(new THREE.Vector2(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1), camera);
            const hit = ray.ray.intersectPlane(ground, new THREE.Vector3());
            if (!hit || hit.distanceTo(camera.position) > 10) { setStatus("Point toward the floor and tap again."); return; }
            model.position.copy(hit); model.visible = true;
            setStatus("Tap another floor position to move the furniture. Size and floor alignment are estimates.");
          });
        },
      };
      xr.addCameraPipelineModules([xr.GlTextureRenderer.pipelineModule(), xr.Threejs.pipelineModule(), xr.XrController.pipelineModule(), module]);
      await xr.run({ canvas });
      setRunning(true);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not start camera AR.");
      try { xrRef.current?.stop(); } catch { /* already stopped */ }
    } finally { setBusy(false); }
  }

  return <main className="relative min-h-dvh bg-black text-white">
    <canvas ref={canvasRef} className="fixed inset-0 h-full w-full touch-none" />
    <div className="absolute inset-x-0 top-0 bg-black/75 p-4 text-sm" role="status"><strong>{name}</strong><p className="mt-1">{status}</p><p className="mt-1">Experimental: size and floor position are not verified.</p></div>
    {!running && <button type="button" disabled={busy} onClick={() => void start()} className="absolute bottom-16 left-1/2 -translate-x-1/2 bg-[#f15a22] px-6 py-3 font-semibold disabled:opacity-50">{busy ? "Loading…" : "Start camera"}</button>}
    <p className="absolute bottom-2 left-2 right-2 text-center text-[10px] text-white/80">Includes XR Engine by Niantic Spatial, Inc. <a className="underline" href="https://github.com/8thwall/engine/blob/main/LICENSE">License</a></p>
  </main>;
}
