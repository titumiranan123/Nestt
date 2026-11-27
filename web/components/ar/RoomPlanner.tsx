"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { arAssets, catalogArAssets, getArAssetUrl, type ArAsset } from "@/lib/ar-assets";
import { decodeRoomDesign, emptyRoom, roomItemLimit, type PlacedItem, type RoomDesign } from "@/lib/ar-room-design";
import { ArPhoneQr } from "@/components/ar/ArPhoneQr";
import { RoomFitPanel } from "@/components/ar/RoomFitPanel";
import { homePageFont } from "@/lib/fonts";
import type { RoomFit } from "@/lib/room-fit";

type ThreeRuntime = {
  THREE: typeof import("three");
  camera: import("three").PerspectiveCamera;
  controls: InstanceType<typeof import("three/examples/jsm/controls/OrbitControls.js").OrbitControls>;
  floor: import("three").Mesh;
  groups: Map<string, import("three").Group>;
  resizeRoom: (width: number, length: number) => void;
  removeItem: (id: string) => void;
  loadItems: (items: PlacedItem[]) => void;
  animate: () => void;
  frame: number;
};

const STORAGE_KEY = "nestt-room-design-v1";
const sampleAssets = arAssets.filter((asset) => asset.placement === "floor");
const roomControl = "min-h-11 whitespace-normal text-sm transition-colors";
const secondaryControl = `${roomControl} border border-[#d9d4ca] bg-white hover:bg-[#f7f5f0] active:bg-[#eee9df]`;
const primaryControl = `${roomControl} bg-[#f15a22] px-4 font-semibold text-white not-disabled:hover:bg-[#d74a15] not-disabled:active:bg-[#ba4317] disabled:cursor-not-allowed disabled:opacity-50`;

function makeItem(asset: ArAsset, x: number, z: number): PlacedItem {
  const id = crypto.randomUUID?.() ?? `item-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return { id, slug: asset.slug, productVariantId: asset.variantId, name: asset.name, x, y: 0, z, rotation: 0 };
}

function disposeMeshes(group: import("three").Object3D) {
  const materials = new Set<import("three").Material>();
  const textures = new Set<import("three").Texture>();
  group.traverse((node) => {
    const mesh = node as import("three").Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry.dispose();
    for (const material of [mesh.material].flat()) materials.add(material);
  });
  for (const material of materials) {
    for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
    material.dispose();
  }
  for (const texture of textures) texture.dispose();
}

function RoomDimensionInput({ label, size, change }: { label: string; size: number; change: (value: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <label className="min-w-0 text-sm text-[#6d685f]">
      {label}
      <input type="number" min="1" max="8" step="0.01" value={draft ?? size}
        onChange={(event) => {
          const text = event.currentTarget.value;
          setDraft(text);
          const value = Number(text);
          if (value >= 1 && value <= 8) change(value);
        }}
        onBlur={() => setDraft(null)}
        className="mt-1 min-h-11 w-full border border-[#ded9d0] px-3 text-base text-[#28251f] outline-none focus:border-[#f15a22] xl:text-sm" />
    </label>
  );
}

export function RoomPlanner({ catalog: initialCatalog, roomOptions, androidStoreUrl, iosStoreUrl }: {
  catalog: ArAsset[]; roomOptions: { id: string; name: string }[]; androidStoreUrl?: string; iosStoreUrl?: string;
}) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const runtimeRef = useRef<ThreeRuntime | null>(null);
  const dragRef = useRef<{ id: string; pointerId: number; xOffset: number; zOffset: number } | null>(null);
  const [design, setDesign] = useState<RoomDesign>(emptyRoom);
  const [hydrated, setHydrated] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [renderState, setRenderState] = useState<"loading" | "ready" | "failed">("loading");
  const [failedItems, setFailedItems] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [sharing, setSharing] = useState(false);
  const [shareLink, setShareLink] = useState("");
  const [catalog, setCatalog] = useState(initialCatalog);
  const availableAssets = useMemo(() => [...catalog.filter((asset) => asset.placement === "floor"), ...sampleAssets], [catalog]);
  const assetsById = useMemo(() => new Map(availableAssets.map((asset) => [asset.slug, asset])), [availableAssets]);
  const initialAssetsById = useMemo(() => new Map([...initialCatalog.filter((asset) => asset.placement === "floor"), ...sampleAssets]
    .map((asset) => [asset.slug, asset])), [initialCatalog]);
  const sceneAssets = useRef(assetsById);
  const selectedItem = design.items.find((item) => item.id === selectedId);
  const selectedAsset = selectedItem && assetsById.get(selectedItem.productVariantId ?? selectedItem.slug ?? "");
  const unavailableItems = design.items.filter((item) => failedItems.includes(item.id) || !assetsById.has(item.productVariantId ?? item.slug ?? ""));

  useEffect(() => { sceneAssets.current = assetsById; }, [assetsById]);

  useEffect(() => {
    let disposed = false;
    setRenderState("loading");
    let runtime: ThreeRuntime | undefined;
    let cleanup: (() => void) | undefined;
    void (async () => {
      const [THREE, { OrbitControls }, { GLTFLoader }] = await Promise.all([
        import("three"), import("three/examples/jsm/controls/OrbitControls.js"), import("three/examples/jsm/loaders/GLTFLoader.js"),
      ]);
      if (disposed || !canvasRef.current) return;
      const host = canvasRef.current;
      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#eee9df");
      scene.fog = new THREE.Fog("#eee9df", 12, 25);
      const camera = new THREE.PerspectiveCamera(42, host.clientWidth / Math.max(1, host.clientHeight), 0.1, 100);
      camera.position.set(6.4, 7.5, 7.4);
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(host.clientWidth, host.clientHeight);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      host.appendChild(renderer.domElement);
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.cursorStyle = "grab";
      controls.target.set(0, 0.7, 0);
      controls.enableDamping = true;
      controls.maxPolarAngle = Math.PI * 0.48;
      controls.minDistance = 3.5;
      controls.maxDistance = 15;
      scene.add(new THREE.HemisphereLight(0xffffff, 0x9c8f7c, 2.1));
      const sun = new THREE.DirectionalLight(0xffffff, 3.2);
      sun.position.set(-4, 8, 5);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      scene.add(sun);
      const floorMaterial = new THREE.MeshStandardMaterial({ color: "#cbbda8", roughness: 0.85 });
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), floorMaterial);
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      floor.name = "planner-floor";
      scene.add(floor);
      const grid = new THREE.GridHelper(8, 16, 0x8c8172, 0xb8ac9b);
      grid.position.y = 0.012;
      scene.add(grid);
      const walls = new THREE.Group();
      const wallMaterial = new THREE.MeshStandardMaterial({ color: "#f6f1e8", roughness: 0.92, side: THREE.DoubleSide });
      const back = new THREE.Mesh(new THREE.PlaneGeometry(1, 2.8), wallMaterial);
      walls.add(back);
      const side = new THREE.Mesh(new THREE.PlaneGeometry(1, 2.8), wallMaterial);
      side.rotation.y = Math.PI / 2;
      walls.add(side);
      scene.add(walls);
      const groups = new Map<string, import("three").Group>();
      const resizeRoom = (width: number, length: number) => {
        floor.scale.set(width, length, 1);
        back.position.set(0, 1.4, -length / 2);
        back.scale.x = width;
        side.position.set(-width / 2, 1.4, 0);
        side.scale.x = length;
      };
      const removeItem = (id: string) => {
        const group = groups.get(id);
        if (!group) return;
        scene.remove(group);
        disposeMeshes(group);
        groups.delete(id);
      };
      const resize = () => {
        if (!host.isConnected) return;
        camera.aspect = host.clientWidth / Math.max(1, host.clientHeight);
        camera.updateProjectionMatrix();
        renderer.setSize(host.clientWidth, host.clientHeight);
      };
      const animate = () => {
        controls.update();
        renderer.render(scene, camera);
        runtime!.frame = requestAnimationFrame(animate);
      };
      runtime = { THREE, camera, controls, floor, groups, resizeRoom, removeItem, animate, frame: 0, loadItems: () => undefined };
      runtimeRef.current = runtime;
      runtime.animate();
      const observer = new ResizeObserver(resize);
      observer.observe(host);
      const loader = new GLTFLoader();
      let disposedModels = false;
      const loadItems = (items: PlacedItem[]) => {
        for (const item of items) {
          const asset = sceneAssets.current.get(item.productVariantId ?? item.slug ?? "");
          if (!asset) { removeItem(item.id); continue; }
          const url = getArAssetUrl(asset);
          const geometryKey = JSON.stringify([url, asset.dimensionsVerified ? asset.dimensionsMm : null]);
          if (groups.get(item.id)?.userData.geometryKey === geometryKey) continue;
          removeItem(item.id);
          const group = new THREE.Group();
          group.position.set(item.x, 0, item.z);
          group.rotation.y = item.rotation;
          group.userData.geometryKey = geometryKey;
          groups.set(item.id, group);
          scene.add(group);
          loader.load(url, (gltf) => {
            const model = gltf.scene;
            if (disposedModels || groups.get(item.id) !== group) { disposeMeshes(model); return; }
            const bounds = new THREE.Box3().setFromObject(model);
            if (bounds.isEmpty()) { disposeMeshes(model); setFailedItems((current) => [...current, item.id]); return; }
            const center = bounds.getCenter(new THREE.Vector3());
            const normalized = new THREE.Group();
            const origin = new THREE.Vector3(center.x, bounds.min.y, center.z);
            if (asset.dimensionsVerified) {
              const native = bounds.getSize(new THREE.Vector3());
              if (native.x <= 0 || native.y <= 0 || native.z <= 0) {
                disposeMeshes(model);
                setFailedItems((current) => [...current, item.id]);
                return;
              }
              const [width, height, depth] = asset.dimensionsMm;
              normalized.scale.set(width / (1000 * native.x), height / (1000 * native.y), depth / (1000 * native.z));
            }
            normalized.position.copy(origin.multiply(normalized.scale).negate());
            normalized.add(model);
            setFailedItems((current) => current.filter((id) => id !== item.id));
            model.traverse((node) => { if ((node as import("three").Mesh).isMesh) { (node as import("three").Mesh).castShadow = true; (node as import("three").Mesh).receiveShadow = true; } });
            group.add(normalized);
          }, undefined, () => { if (!disposedModels && groups.get(item.id) === group) setFailedItems((current) => [...current, item.id]); });
        }
      };
      runtime.loadItems = loadItems;
      cleanup = () => {
        disposedModels = true;
        observer.disconnect();
        cancelAnimationFrame(runtime!.frame);
        controls.dispose();
        disposeMeshes(scene);
        grid.geometry.dispose();
        (Array.isArray(grid.material) ? grid.material : [grid.material]).forEach((material) => material.dispose());
        renderer.dispose();
        renderer.domElement.remove();
      };
      setRenderState("ready");
    })().catch(() => { if (!disposed) setRenderState("failed"); });
    return () => { disposed = true; cleanup?.(); runtimeRef.current = null; };
  }, []);

  useEffect(() => {
    runtimeRef.current?.resizeRoom(design.width, design.length);
  }, [design.width, design.length, renderState]);

  useEffect(() => {
    const runtime = runtimeRef.current;
    if (!runtime) return;
    for (const item of design.items) {
      const group = runtime.groups.get(item.id);
      if (group) { group.position.set(item.x, 0, item.z); group.rotation.y = item.rotation; }
    }
    for (const id of runtime.groups.keys()) if (!design.items.some((item) => item.id === id)) runtime.removeItem(id);
    runtime.loadItems(design.items);
  }, [assetsById, design.items, renderState]);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams(window.location.search);
    void (async () => {
      const shareId = params.get("share");
      let next: RoomDesign | null = null;
      if (shareId) {
        try {
          const response = await fetch(`/api/ar/designs/${encodeURIComponent(shareId)}`, { signal: controller.signal });
          if (response.ok) next = decodeRoomDesign((await response.json()).room);
        } catch { /* An unavailable share is reported below. */ }
      } else if (params.has("design")) {
        next = decodeRoomDesign(params.get("design"));
      } else {
        try { next = decodeRoomDesign(localStorage.getItem(STORAGE_KEY)); } catch { /* Storage is optional. */ }
      }
      if (controller.signal.aborted) return;
      if ((shareId || params.has("design")) && !next) setNotice("This shared room could not be opened.");
      const variant = params.get("variant");
      const asset = variant ? initialAssetsById.get(variant) : undefined;
      const room = next ?? emptyRoom;
      if (asset && room.items.length < roomItemLimit && !room.items.some((item) => item.productVariantId === variant)) {
        const item = makeItem(asset, 0, 0);
        setDesign({ ...room, items: [...room.items, item] });
        setSelectedId(item.id);
      } else {
        setDesign(room);
        if (variant && !asset) setNotice("This product variant is unavailable in the room planner.");
      }
      setHydrated(true);
    })();
    return () => controller.abort();
  }, [initialAssetsById]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const isSharedLink = params.has("share") || params.has("design");
    if (hydrated && !isSharedLink) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(design)); } catch { /* The room is still editable. */ }
    }
  }, [design, hydrated]);

  const addItem = (asset: ArAsset) => {
    if (!hydrated || design.items.length >= roomItemLimit) return;
    const layout = [
      { x: -0.9, z: -0.35 }, { x: 0, z: 0.55 }, { x: 1.15, z: -0.35 },
      { x: -1.35, z: -1.1 }, { x: 1.35, z: 1.05 }, { x: 0, z: -1.25 },
    ];
    const position = layout[design.items.length % layout.length];
    const next = makeItem(asset, position.x, position.z);
    setDesign((current) => ({ ...current, items: [...current.items, next] }));
    setSelectedId(next.id);
  };

  async function refreshCatalog(signal: AbortSignal) {
    const response = await fetch("/api/ar/catalog", { cache: "no-store", signal });
    if (!response.ok) throw new Error("AR catalog unavailable");
    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error("Invalid AR catalog");
    if (!signal.aborted) setCatalog(catalogArAssets(rows));
  }

  function placeFit({ asset, placement }: RoomFit) {
    if (!hydrated || design.items.length >= roomItemLimit) return;
    const item = { ...makeItem(asset, placement.x, placement.z), rotation: placement.rotation };
    setDesign({ ...design, items: [...design.items, item] });
    setSelectedId(item.id);
  }

  const updateSelected = (patch: Partial<PlacedItem>) => setDesign((current) => ({ ...current, items: current.items.map((item) => item.id === selectedId ? { ...item, ...patch } : item) }));
  const removeSelected = () => { if (!selectedId) return; setDesign((current) => ({ ...current, items: current.items.filter((item) => item.id !== selectedId) })); setSelectedId(null); };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const runtime = runtimeRef.current;
    if (!runtime || dragRef.current) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const pointer = new runtime.THREE.Vector2(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    const raycaster = new runtime.THREE.Raycaster(); raycaster.setFromCamera(pointer, runtime.camera);
    const hits = raycaster.intersectObjects([...runtime.groups.values()], true);
    const group = hits[0] && [...runtime.groups.entries()].find(([, candidate]) => { let node: import("three").Object3D | null = hits[0].object; while (node && node.parent !== candidate) node = node.parent; return node?.parent === candidate; });
    if (group) {
      setSelectedId(group[0]);
      const floorHit = raycaster.intersectObject(runtime.floor)[0];
      if (!floorHit) return;
      dragRef.current = { id: group[0], pointerId: event.pointerId, xOffset: group[1].position.x - floorHit.point.x, zOffset: group[1].position.z - floorHit.point.z };
      runtime.controls.enabled = false;
      if (runtime.controls.domElement) runtime.controls.domElement.style.cursor = "grabbing";
      event.currentTarget.setPointerCapture(event.pointerId);
    }
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current; const runtime = runtimeRef.current;
    if (!drag || drag.pointerId !== event.pointerId || !runtime) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const pointer = new runtime.THREE.Vector2(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    const raycaster = new runtime.THREE.Raycaster(); raycaster.setFromCamera(pointer, runtime.camera);
    const hit = raycaster.intersectObject(runtime.floor)[0];
    if (!hit) return;
    const x = Math.max(-design.width / 2 + 0.2, Math.min(design.width / 2 - 0.2, hit.point.x + drag.xOffset));
    const z = Math.max(-design.length / 2 + 0.2, Math.min(design.length / 2 - 0.2, hit.point.z + drag.zOffset));
    const group = runtime.groups.get(drag.id); if (group) group.position.set(x, 0, z);
    setDesign((current) => ({ ...current, items: current.items.map((item) => item.id === drag.id ? { ...item, x, z } : item) }));
  };

  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    const controls = runtimeRef.current?.controls;
    if (controls) {
      controls.enabled = true;
      controls.cursorStyle = "grab";
    }
    dragRef.current = null;
  };

  async function share() {
    setSharing(true);
    setShareLink("");
    const url = new URL("/room-planner", window.location.origin);
    try {
      const response = await fetch("/api/ar/designs", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ room: design, shareEnabled: true }),
      });
      if (!response.ok) throw new Error("Sharing service unavailable");
      const { shareId } = await response.json();
      if (typeof shareId !== "string" || !shareId) throw new Error("Missing share ID");
      url.searchParams.set("share", shareId);
    } catch {
      url.searchParams.set("design", JSON.stringify(design));
    }
    setShareLink(url.toString());
    try {
      await navigator.clipboard.writeText(url.toString());
      setNotice("Share link copied.");
    } catch { setNotice("Copy the share link from the field below."); }
    setSharing(false);
  }

  return (
    <div className={`${homePageFont.className} min-h-screen bg-[#f7f5f0] text-[#24231f] [font-variation-settings:'opsz'_14]`}>
      <main className="mx-auto max-w-[1500px] px-4 pb-10 pt-6 sm:px-7 sm:pt-7 lg:px-10">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link href="/" className="text-xs text-[#77736c] hover:text-[#a2513d]">Home / Room designer</Link>
            <p className="mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-[#a2513d]">Nestt Kreativ</p>
            <h1 className="storefront-section-title mt-2 font-semibold">Design your room</h1>
            <p className="mt-2 text-base leading-6 text-[#706c64]">Build a room, arrange furniture, and save a design to share.</p>
          </div>
          <div className="flex flex-wrap gap-2 max-sm:w-full">
            <button type="button" onClick={() => { setDesign(emptyRoom); setSelectedId(null); }}
              className={`${secondaryControl} flex-1 px-4 sm:flex-none`}>Reset room</button>
            <button type="button" onClick={() => void share()} disabled={!hydrated || sharing || !design.items.length}
              className={`${primaryControl} flex-1 sm:flex-none`}>{sharing ? "Creating link…" : "Share design ↗"}</button>
          </div>
        </div>

        <div className="mb-6 border border-[#e3dfd7] bg-white p-4 text-sm leading-5 text-[#625e56]">
          <div className="flex flex-wrap items-center gap-3">
            <a href={design.items.length ? `nestt://room-planner?design=${encodeURIComponent(JSON.stringify({ ...design, items: design.items.map((item) => ({ ...item, y: item.y ?? 0 })) }))}` : "nestt://room-planner"}
              className={`${primaryControl} inline-flex items-center justify-center text-center max-sm:w-full`}>Open camera AR in the app</a>
            {androidStoreUrl && <a href={androidStoreUrl} className="font-semibold text-[#a2513d] underline underline-offset-4 hover:text-[#7c3d2d]">Install for Android</a>}
            {iosStoreUrl && <a href={iosStoreUrl} className="font-semibold text-[#a2513d] underline underline-offset-4 hover:text-[#7c3d2d]">Install for iPhone</a>}
          </div>
          <p className="mt-2">After installing, return to this page and tap Open camera AR. {design.items.length ? "Your layout opens in the app. Choose a new floor origin before placing the furniture." : "The app starts with a sample coffee table; you can add more furniture."}</p>
          {!androidStoreUrl && !iosStoreUrl && <p className="mt-1 text-[#9d5b45]">App store links are not published yet.</p>}
        </div>

        <div className="grid border border-[#e3dfd7] bg-white md:grid-cols-2 xl:min-h-[690px] xl:grid-cols-[260px_minmax(0,1fr)_270px]">
          <section className="relative min-h-[clamp(290px,70vw,450px)] min-w-0 overflow-hidden bg-[#eee9df] md:col-span-2 xl:col-span-1 xl:col-start-2 xl:row-start-1" aria-label="Interactive 3D room">
            <div ref={canvasRef} className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing"
              onPointerDownCapture={onPointerDown} onPointerMove={onPointerMove}
              onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onLostPointerCapture={onPointerUp} />
            {renderState !== "ready" && <div role="status" className="pointer-events-none absolute inset-0 grid place-items-center px-5 text-center text-sm text-[#706c64]">
              {renderState === "failed" ? "3D rendering is unavailable. You can still open individual models or share this room." : "Loading your room…"}
            </div>}
            <div className="pointer-events-none absolute left-3 top-3 max-w-[calc(100%-1.5rem)] bg-white/90 px-2.5 py-2 text-xs leading-4 text-[#625e56]">
              Drag furniture to arrange · Drag empty space to orbit · Pinch or scroll to zoom
            </div>
            <div className="pointer-events-none absolute bottom-3 left-3 bg-white/90 px-2.5 py-2 text-xs text-[#625e56]">
              {design.items.length} item{design.items.length === 1 ? "" : "s"} in room
            </div>
          </section>

          <aside className="min-w-0 border-t border-[#e3dfd7] p-4 sm:p-5 md:border-r xl:col-start-1 xl:row-start-1 xl:border-t-0">
            <h2 className="text-xl font-semibold">Room dimensions</h2>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <RoomDimensionInput label="Width (m)" size={design.width}
                change={(width) => setDesign((current) => ({ ...current, width }))} />
              <RoomDimensionInput label="Length (m)" size={design.length}
                change={(length) => setDesign((current) => ({ ...current, length }))} />
            </div>
            <a href="#room-fit" className="mt-3 inline-block text-sm font-semibold text-[#a2513d] underline underline-offset-4">
              Find furniture that fits
            </a>
            <h2 className="mt-6 text-xl font-semibold">Add furniture</h2>
            <div className="mt-3 max-h-[370px] space-y-2 overflow-y-auto">
              {availableAssets.map((asset) => (
                <button key={asset.slug} type="button" onClick={() => addItem(asset)}
                  disabled={!hydrated || design.items.length >= roomItemLimit}
                  className="flex min-h-[66px] w-full items-center justify-between gap-3 border border-[#ebe7df] px-3 py-2 text-left transition-colors enabled:hover:border-[#d4a18c] enabled:hover:bg-[#fcfaf7] enabled:active:bg-[#f7f0e8] disabled:cursor-not-allowed disabled:opacity-50">
                  <span className="min-w-0 wrap-anywhere">
                    <span className="block text-xs font-semibold text-[#a2513d]">{asset.category}</span>
                    <span className="mt-1 block text-base/5 font-medium">{asset.name}</span>
                  </span>
                  <span aria-hidden="true" className="text-xl text-[#f15a22]">+</span>
                </button>
              ))}
            </div>
            <p className="mt-4 text-xs leading-5 text-[#706c64]">{catalog.some((asset) => asset.placement === "floor") ? "Includes published product variants and sample models." : "Sample models are available for layout previews."}</p>
          </aside>

          <aside className="min-w-0 border-t border-[#e3dfd7] p-4 sm:p-5 xl:col-start-3 xl:row-start-1 xl:border-l xl:border-t-0">
            <h2 className="text-xl font-semibold">{selectedItem ? "Selected item" : "Your design"}</h2>
            {selectedItem ? <>
              <h3 className="mt-3 text-base font-semibold wrap-anywhere">{selectedAsset?.name ?? selectedItem.name ?? "Furniture"}</h3>
              <p className="mt-2 text-sm leading-5 text-[#706c64]">Choose an item on the room floor to move it. Use the controls to rotate or remove it.</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <button type="button" onClick={() => updateSelected({ rotation: selectedItem.rotation - Math.PI / 4 })}
                  className={`${secondaryControl} flex-1 px-2`}>↶ Rotate</button>
                <button type="button" onClick={() => updateSelected({ rotation: selectedItem.rotation + Math.PI / 4 })}
                  className={`${secondaryControl} flex-1 px-2`}>Rotate ↷</button>
              </div>
              <button type="button" onClick={removeSelected}
                className={`${roomControl} mt-2 w-full border border-[#d8b8ad] px-2 font-semibold text-[#9d3b23] hover:bg-[#fff6f3] active:bg-[#f9e8e0]`}>Remove from room</button>
            </> : <p className="mt-2 text-sm leading-5 text-[#706c64]">Choose furniture from the catalogue and place it in your room. Your design is saved on this device automatically.</p>}

            <div className="mt-6 border-t border-[#e9e5de] pt-5">
              <h3 className="text-base font-semibold">In this room</h3>
              {design.items.length === 0 ? <p className="mt-3 text-sm text-[#706c64]">No furniture yet.</p> : (
                <ul className="mt-2 space-y-2">
                  {design.items.map((item) => {
                    const asset = assetsById.get(item.productVariantId ?? item.slug ?? "");
                    return <li key={item.id}>
                      <button type="button" onClick={() => setSelectedId(item.id)} aria-pressed={selectedId === item.id}
                        className={`${roomControl} flex w-full flex-wrap items-center justify-between gap-x-2 gap-y-1 border px-3 py-2.5 text-left wrap-anywhere ${selectedId === item.id ? "border-[#f15a22] bg-[#fff8f4]" : "border-[#ebe7df] hover:bg-[#faf9f6] active:bg-[#eee9df]"}`}>
                        <span>{asset?.name ?? item.name ?? "Furniture"}</span>
                        {asset && <span className="text-xs text-[#706c64]">{asset.dimensionsMm[0]} × {asset.dimensionsMm[2]} mm</span>}
                      </button>
                    </li>;
                  })}
                </ul>
              )}
            </div>

            <div className="mt-6 flex flex-col gap-2">
              <h3 className="text-base font-semibold">Model previews</h3>
              {[...new Set(design.items.map((item) => item.productVariantId ?? item.slug))].map((slug) => slug && assetsById.has(slug) ? (
                <Link key={slug} href={`/ar/${encodeURIComponent(slug)}`}
                  className="inline-flex min-h-11 items-center text-sm font-semibold text-[#a2513d] underline underline-offset-4 wrap-anywhere hover:text-[#7c3d2d]">View {assetsById.get(slug)?.name} →</Link>
              ) : null)}
            </div>
          </aside>
        </div>

        <RoomFitPanel design={design} assets={assetsById} roomOptions={roomOptions} ready={hydrated}
          refresh={refreshCatalog} onPlace={placeFit} />

        {!!unavailableItems.length && <p role="status" className="mt-4 text-sm text-[#9d3b23]">{unavailableItems.length} room {unavailableItems.length === 1 ? "item could" : "items could"} not be loaded.</p>}
        {shareLink && <div className="mt-4">
          <label className="block text-sm font-semibold">
            Share link
            <input readOnly value={shareLink} aria-describedby="share-layout-access" onFocus={(event) => event.currentTarget.select()}
              className="mt-1 min-h-11 w-full border border-[#ded9d0] bg-white px-3 text-base font-normal" />
          </label>
          <p id="share-layout-access" className="mt-1 text-sm text-[#625e56]">Anyone with the link can view this layout.</p>
        </div>}
        {notice && <p role="status" className="fixed bottom-5 left-1/2 z-50 w-max max-w-[calc(100%-2rem)] -translate-x-1/2 bg-[#24231f] px-5 py-3 text-sm text-white shadow-lg">{notice}</p>}
        <ArPhoneQr path="/room-planner" description="Scan to start a new room in the app. To send this exact layout, use Share design above." />
        <p className="mt-4 text-xs leading-5 text-[#706c64]">Enter room dimensions in metres. In camera AR, choose a floor origin to align the layout with your space.</p>
      </main>
    </div>
  );
}
