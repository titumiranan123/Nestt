"use client";

import Link from "next/link";
import { createElement, useEffect, useMemo, useRef, useState } from "react";
import { Box, ChevronLeft, Copy, Grid2X2, Heart, List, Minus, Plus, RotateCcw, RotateCw, Search, Share2, SlidersHorizontal, Trash2, X, ArrowLeftRight } from "lucide-react";
import { arAssets, catalogArAssets, getArAssetUrl, type ArAsset } from "@/lib/ar-assets";
import { decodeRoomDesign, emptyRoom, roomItemLimit, type PlacedItem, type RoomDesign } from "@/lib/ar-room-design";
import { useCart } from "@/components/cart/CartProvider";
import { homePageFont } from "@/lib/fonts";

type ThreeRuntime = {
  THREE: typeof import("three");
  camera: import("three").PerspectiveCamera;
  controls: InstanceType<typeof import("three/examples/jsm/controls/OrbitControls.js").OrbitControls>;
  floor: import("three").Mesh;
  rug: import("three").Mesh;
  carpet: import("three").Mesh;
  carpetMaterial: import("three").MeshStandardMaterial;
  wallMaterial: import("three").MeshStandardMaterial;
  sideMaterial: import("three").MeshStandardMaterial;
  groups: Map<string, import("three").Group>;
  resizeRoom: (width: number, length: number, height: number) => void;
  loadInterior: (url?: string) => void;
  removeItem: (id: string) => void;
  loadItems: (items: PlacedItem[]) => void;
  animate: () => void;
  frame: number;
};

const STORAGE_KEY = "nestt-room-design-v1";
const demoAssets: ArAsset[] = [
  { slug: "demo-bed", name: "Elmstead bed frame", category: "Beds", description: "Sample bed model", modelUrl: "/assets/demo-catalog/elmstead-bed-frame/standard.glb", image: "/assets/demo-catalog/elmstead-bed-frame/standard-hero.webp", dimensionsMm: [1600, 1000, 2100], placement: "floor" },
  { slug: "demo-drawer", name: "Harbor drawer cabinet", category: "Storage", description: "Sample drawer cabinet", modelUrl: "/assets/demo-catalog/harbor-drawer-cabinet/standard.glb", image: "/assets/demo-catalog/harbor-drawer-cabinet/standard-hero.webp", dimensionsMm: [800, 1000, 450], placement: "floor" },
  { slug: "demo-chair", name: "Linden lounge chair", category: "Lounge chair", description: "Sample lounge chair", modelUrl: "/assets/demo-catalog/linden-lounge-chair/standard.glb", image: "/assets/demo-catalog/linden-lounge-chair/standard-hero.webp", dimensionsMm: [800, 800, 800], placement: "floor" },
];
const sampleAssets = [...demoAssets, ...arAssets.filter((asset) => asset.placement === "floor")];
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

function RoomFloorPlan({ width, length, onChange }: { width: number; length: number; onChange: (value: { width?: number; length?: number }) => void }) {
  const active = useRef<"width" | "length" | null>(null);
  const update = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!active.current) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const position = active.current === "width" ? (event.clientX - bounds.left) / bounds.width : (event.clientY - bounds.top) / bounds.height;
    const value = Math.round(Math.max(1, Math.min(8, (position * 240 - 30) / 20)) * 10) / 10;
    onChange(active.current === "width" ? { width: value } : { length: value });
  };
  return <div className="mt-5 rounded-xl bg-neutral-100 p-3"><p className="text-xs font-semibold text-neutral-600">Floor plan · drag orange handles</p><svg viewBox="0 0 240 240" className="mx-auto mt-2 w-full max-w-56 touch-none" role="img" aria-label="Floor plan with draggable width and length handles" onPointerMove={update} onPointerUp={() => { active.current = null; }} onPointerCancel={() => { active.current = null; }}>
    <rect x="30" y="30" width={width * 20} height={length * 20} fill="white" stroke="#555" strokeWidth="3"/>
    <text x={30 + width * 10} y="20" textAnchor="middle" fontSize="11" fill="#555">{width.toFixed(1)} m</text><text x="7" y={35 + length * 10} fontSize="10" fill="#555">{length.toFixed(1)}</text>
    <circle cx={30 + width * 20} cy={30 + length * 10} r="8" fill="#f15a22" onPointerDown={(event) => { active.current = "width"; event.currentTarget.ownerSVGElement?.setPointerCapture(event.pointerId); }}/><circle cx={30 + width * 10} cy={30 + length * 20} r="8" fill="#f15a22" onPointerDown={(event) => { active.current = "length"; event.currentTarget.ownerSVGElement?.setPointerCapture(event.pointerId); }}/>
  </svg></div>;
}

export function RoomPlanner({ catalog: initialCatalog, returnHref = "/", previewDesign }: {
  catalog: ArAsset[];
  returnHref?: string;
  previewDesign?: RoomDesign;
}) {
  const cart = useCart();
  const canvasRef = useRef<HTMLDivElement>(null);
  const selectionRef = useRef<string | null>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const runtimeRef = useRef<ThreeRuntime | null>(null);
  const dragRef = useRef<{ id: string; pointerId: number; xOffset: number; zOffset: number } | null>(null);
  const [design, setDesign] = useState<RoomDesign>(emptyRoom);
  const [hydrated, setHydrated] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [rotateOpen, setRotateOpen] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const [suggestionTab, setSuggestionTab] = useState<"similar" | "complementary">("similar");
  const [swapHistory, setSwapHistory] = useState<{ itemId: string; original: PlacedItem; category: string; swappedSlug: string } | null>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);
  useEffect(() => { selectionRef.current = selectedId; }, [selectedId]);
  const [renderState, setRenderState] = useState<"loading" | "ready" | "failed">("loading");
  const [failedItems, setFailedItems] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [sharing, setSharing] = useState(false);
  const [shareLink, setShareLink] = useState("");
  const catalog = initialCatalog;
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [panel, setPanel] = useState<"add" | "list" | "favorites" | "room" | "summary" | "item">("add");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [sort, setSort] = useState("featured");
  const [sizeFilter, setSizeFilter] = useState("all");
  const [wallTarget, setWallTarget] = useState<"back" | "side">("back");
  const [modelViewerReady, setModelViewerReady] = useState(false);
  const [photoIndex, setPhotoIndex] = useState(0);
  useEffect(() => { void import("@google/model-viewer").then(() => setModelViewerReady(true)).catch(() => undefined); try { setFavorites(JSON.parse(localStorage.getItem("nestt-room-favorites") || "[]")); } catch { /* Optional local preferences. */ } }, []);
  const [showColors, setShowColors] = useState(false);
  const [showMeasurements, setShowMeasurements] = useState(false);
  const [view, setView] = useState<"dollhouse" | "top" | "side" | "side-left">("dollhouse");
  const availableAssets = useMemo(() => [...catalog.filter((asset) => asset.placement === "floor"), ...sampleAssets], [catalog]);
  const assetsById = useMemo(() => new Map(availableAssets.map((asset) => [asset.slug, asset])), [availableAssets]);
  const initialAssetsById = useMemo(() => new Map([...initialCatalog.filter((asset) => asset.placement === "floor"), ...sampleAssets]
    .map((asset) => [asset.slug, asset])), [initialCatalog]);
  const sceneAssets = useRef(assetsById);
  const categories = useMemo(() => ["All", ...new Set(availableAssets.map((asset) => asset.category))], [availableAssets]);
  const visibleAssets = availableAssets.filter((asset) => (panel !== "favorites" || favorites.includes(asset.slug)) && (sizeFilter === "all" || (sizeFilter === "compact" ? asset.dimensionsMm[0] < 1000 : asset.dimensionsMm[0] >= 1000)) && (category === "All" || asset.category === category) && `${asset.name} ${asset.category}`.toLowerCase().includes(query.toLowerCase())).sort((a, b) => sort === "name" ? a.name.localeCompare(b.name) : sort === "price" ? (a.price ?? Infinity) - (b.price ?? Infinity) : 0);
  const total = design.items.reduce((sum, item) => sum + (assetsById.get(item.productVariantId ?? item.slug ?? "")?.price ?? 0), 0);
  const toggleFavorite = (slug: string) => setFavorites((current) => { const next = current.includes(slug) ? current.filter((item) => item !== slug) : [...current, slug]; try { localStorage.setItem("nestt-room-favorites", JSON.stringify(next)); } catch { /* Optional local preferences. */ } return next; });
  const selectedItem = design.items.find((item) => item.id === selectedId);
  const selectedAsset = selectedItem && assetsById.get(selectedItem.productVariantId ?? selectedItem.slug ?? "");
  const suggestionCategory = swapHistory?.itemId === selectedId ? swapHistory.category : selectedAsset?.category;
  const suggestions = availableAssets.filter((asset) => asset.slug !== (swapHistory?.itemId === selectedId ? (swapHistory.original.productVariantId ?? swapHistory.original.slug) : (selectedItem?.productVariantId ?? selectedItem?.slug)) && (suggestionTab === "similar" ? asset.category === suggestionCategory : asset.category !== suggestionCategory));
  const selectedPhotos = selectedAsset?.image ? [selectedAsset.image, ...(selectedAsset.slug.startsWith("demo-") ? [selectedAsset.image.replace("standard-hero.webp", "standard-angle.webp")] : [])] : [];
  useEffect(() => { setPhotoIndex(0); }, [selectedId, selectedAsset?.slug]);
  const selectedVariants = selectedAsset?.productSlug ? catalog.filter((asset) => asset.productSlug === selectedAsset.productSlug && asset.placement === "floor") : [];
  const unavailableItems = design.items.filter((item) => failedItems.includes(item.id) || !assetsById.has(item.productVariantId ?? item.slug ?? ""));

  useEffect(() => { sceneAssets.current = assetsById; }, [assetsById]);

  useEffect(() => {
    let disposed = false;
    setRenderState("loading");
    let runtime: ThreeRuntime | undefined;
    let cleanup: (() => void) | undefined;
    void (async () => {
      const [THREE, { OrbitControls }, { GLTFLoader }, { EffectComposer }, { RenderPass }, { OutlinePass }, { OutputPass }] = await Promise.all([
        import("three"), import("three/examples/jsm/controls/OrbitControls.js"), import("three/examples/jsm/loaders/GLTFLoader.js"),
        import("three/examples/jsm/postprocessing/EffectComposer.js"), import("three/examples/jsm/postprocessing/RenderPass.js"),
        import("three/examples/jsm/postprocessing/OutlinePass.js"), import("three/examples/jsm/postprocessing/OutputPass.js"),
      ]);
      if (disposed || !canvasRef.current) return;
      const host = canvasRef.current;
      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#d8d6d2");
      const camera = new THREE.PerspectiveCamera(42, host.clientWidth / Math.max(1, host.clientHeight), 0.1, 100);
      camera.position.set(6.4, 7.5, 7.4);
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(host.clientWidth, host.clientHeight);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      host.appendChild(renderer.domElement);
      const composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      const outline = new OutlinePass(new THREE.Vector2(host.clientWidth, host.clientHeight), scene, camera);
      outline.edgeStrength = 4;
      outline.edgeThickness = 2;
      outline.visibleEdgeColor.set("#f6ca00");
      outline.hiddenEdgeColor.set("#f6ca00");
      composer.addPass(outline);
      composer.addPass(new OutputPass());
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
      // A small procedural plank texture keeps the floor crisp at any room size.
      const textureCanvas = document.createElement("canvas");
      textureCanvas.width = 512; textureCanvas.height = 512;
      const ctx = textureCanvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#c4a077"; ctx.fillRect(0, 0, 512, 512);
        for (let y = 0; y < 512; y += 64) {
          ctx.fillStyle = y % 128 ? "#caa980" : "#bb956e"; ctx.fillRect(0, y, 512, 63);
          ctx.fillStyle = "rgba(70,45,28,.2)"; ctx.fillRect(0, y, 512, 2);
          for (let x = (y % 128 ? -110 : 0); x < 512; x += 210) ctx.fillRect(x, y, 2, 64);
          for (let line = 0; line < 12; line++) { ctx.fillStyle = `rgba(95,58,30,${0.025 + (line % 3) * 0.012})`; ctx.fillRect(0, y + 4 + line * 5, 512, 1); }
        }
      }
      const floorTexture = new THREE.CanvasTexture(textureCanvas);
      floorTexture.colorSpace = THREE.SRGBColorSpace;
      floorTexture.wrapS = floorTexture.wrapT = THREE.RepeatWrapping;
      floorTexture.repeat.set(2, 2);
      const floorMaterial = new THREE.MeshStandardMaterial({ map: floorTexture, roughness: 0.9 });
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), floorMaterial);
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      floor.name = "planner-floor";
      scene.add(floor);
      const grid = new THREE.GridHelper(8, 16, 0x8c8172, 0xb8ac9b);
      grid.position.y = 0.012;
      grid.visible = false;
      scene.add(grid);
      const rugCanvas = document.createElement("canvas"); rugCanvas.width = 512; rugCanvas.height = 512;
      const rugContext = rugCanvas.getContext("2d");
      if (rugContext) { rugContext.fillStyle = "#e1dbce"; rugContext.fillRect(0, 0, 512, 512); for (let x = 0; x < 512; x += 80) { rugContext.fillStyle = "#55534e"; rugContext.fillRect(x, 0, 36, 512); } }
      const rugTexture = new THREE.CanvasTexture(rugCanvas); rugTexture.colorSpace = THREE.SRGBColorSpace;
      const rug = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: rugTexture, roughness: 1 }));
      rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.014, 0.2); rug.receiveShadow = true; scene.add(rug);
      const carpetMaterial = new THREE.MeshStandardMaterial({ color: "#b8aa96", roughness: 1 });
      const carpet = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), carpetMaterial);
      carpet.rotation.x = -Math.PI / 2; carpet.position.y = 0.014; carpet.receiveShadow = true; carpet.visible = false; scene.add(carpet);
      const walls = new THREE.Group();
      const wallMaterial = new THREE.MeshStandardMaterial({ color: "#e9e3da", roughness: 0.92, side: THREE.DoubleSide });
      const sideMaterial = wallMaterial.clone();
      const trimMaterial = new THREE.MeshStandardMaterial({ color: "#f7f7f5", roughness: 0.8 });
      const glassMaterial = new THREE.MeshStandardMaterial({ color: "#dce8eb", roughness: 0.4 });
      scene.add(walls);
      const groups = new Map<string, import("three").Group>();
      const resizeRoom = (width: number, length: number, height: number) => {
        floor.scale.set(width, length, 1);
        carpet.scale.set(width, length, 1);
        rug.scale.set(Math.min(width * 0.62, 2.5), Math.min(length * 0.52, 2), 1);
        // Rebuild the room shell so openings remain cut through the walls at every size.
        while (walls.children.length) { const child = walls.children[0]; walls.remove(child); child.traverse((node) => { if ((node as import("three").Mesh).isMesh) (node as import("three").Mesh).geometry.dispose(); }); }
        const makeWall = (w: number, h: number, opening: "door" | "window", material: import("three").MeshStandardMaterial) => {
          const shape = new THREE.Shape(); shape.moveTo(-w/2, 0); shape.lineTo(w/2, 0); shape.lineTo(w/2, h); shape.lineTo(-w/2, h); shape.closePath();
          const hole = new THREE.Path(); const ow = opening === "door" ? Math.min(0.85, w * 0.35) : Math.min(1, w * 0.4); const oh = opening === "door" ? Math.min(2.05, h - 0.15) : Math.min(0.9, h * 0.4); const bottom = opening === "door" ? 0.01 : Math.min(1.05, h - oh - 0.1); const x = -w * 0.2;
          hole.moveTo(x-ow/2, bottom); hole.lineTo(x-ow/2, bottom+oh); hole.lineTo(x+ow/2, bottom+oh); hole.lineTo(x+ow/2, bottom); hole.closePath(); shape.holes.push(hole);
          const group = new THREE.Group(); group.add(new THREE.Mesh(new THREE.ShapeGeometry(shape), material));
          const addBox = (bw: number, bh: number, bd: number, px: number, py: number, pz: number, mat = trimMaterial) => { const mesh = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat); mesh.position.set(px, py, pz); group.add(mesh); };
          addBox(ow+0.1, oh+0.08, 0.04, x, bottom+oh/2, -0.03, opening === "window" ? glassMaterial : trimMaterial);
          for (const sx of [-1, 1]) addBox(0.07, oh+0.14, 0.09, x+sx*(ow/2+0.02), bottom+oh/2, 0.02);
          addBox(ow+0.14, 0.07, 0.09, x, bottom+oh+0.04, 0.02);
          if (opening === "window") { addBox(ow+0.14, 0.07, 0.09, x, bottom-0.04, 0.02); addBox(0.05, oh, 0.07, x, bottom+oh/2, 0.03); }
          addBox(w, 0.09, 0.09, 0, h, 0); addBox(w, 0.1, 0.09, 0, 0.05, 0.02);
          for (const sx of [-1, 1]) addBox(0.09, h, 0.09, sx*w/2, h/2, 0);
          return group;
        };
        const back = makeWall(width, height, "door", wallMaterial); back.position.z = -length/2; walls.add(back);
        const side = makeWall(length, height, "window", sideMaterial); side.rotation.y = Math.PI/2; side.position.x = -width/2; walls.add(side);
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
        composer.setSize(host.clientWidth, host.clientHeight);
      };
      const animate = () => {
        controls.update();
        const selected = selectionRef.current ? groups.get(selectionRef.current) : undefined;
        outline.selectedObjects = selected ? [selected] : [];
        if (toolbarRef.current) {
          const bounds = selected && new THREE.Box3().setFromObject(selected);
          if (bounds && !bounds.isEmpty()) {
            const point = bounds.getCenter(new THREE.Vector3()).project(camera);
            const corners = [bounds.min.x, bounds.max.x].flatMap((x) => [bounds.min.y, bounds.max.y].flatMap((y) => [bounds.min.z, bounds.max.z].map((z) => new THREE.Vector3(x, y, z).project(camera))));
            const top = Math.min(...corners.map((corner) => (1 - corner.y) * host.clientHeight / 2));
            toolbarRef.current.style.left = `${Math.max(8, Math.min(host.clientWidth - 8, (point.x + 1) * host.clientWidth / 2))}px`;
            toolbarRef.current.style.top = `${Math.max(105, Math.min(host.clientHeight - 100, top - 8))}px`;
            toolbarRef.current.style.visibility = point.z < 1 ? "visible" : "hidden";
          } else toolbarRef.current.style.visibility = "hidden";
        }
        composer.render();
        runtime!.frame = requestAnimationFrame(animate);
      };
      runtime = { THREE, camera, controls, floor, rug, carpet, carpetMaterial, wallMaterial, sideMaterial, groups, resizeRoom, removeItem, animate, frame: 0, loadItems: () => undefined, loadInterior: () => undefined };
      runtimeRef.current = runtime;
      runtime.animate();
      const observer = new ResizeObserver(resize);
      observer.observe(host);
      const loader = new GLTFLoader();
      let interior: import("three").Object3D | undefined;
      let interiorSequence = 0;
      let disposedModels = false;
      runtime.loadInterior = (url) => {
        const sequence = ++interiorSequence;
        if (interior) { scene.remove(interior); disposeMeshes(interior); interior = undefined; }
        walls.visible = true; floor.visible = true;
        if (!url) return;
        loader.load(url, ({scene: model}) => {
          if (disposedModels || sequence !== interiorSequence) { disposeMeshes(model); return; }
          model.traverse(node => { if ((node as import("three").Mesh).isMesh) { (node as import("three").Mesh).receiveShadow = true; (node as import("three").Mesh).castShadow = true; } });
          interior = model; scene.add(model); walls.visible = false; floor.visible = false;
        }, undefined, () => { if (!disposedModels && sequence === interiorSequence) setNotice("The room interior could not be loaded."); });
      };
      const loadItems = (items: PlacedItem[]) => {
        for (const item of items) {
          const asset = sceneAssets.current.get(item.productVariantId ?? item.slug ?? "");
          if (!asset) { removeItem(item.id); continue; }
          const url = getArAssetUrl(asset);
          const geometryKey = JSON.stringify([url, asset.dimensionsVerified ? asset.dimensionsMm : null]);
          if (groups.get(item.id)?.userData.geometryKey === geometryKey) continue;
          removeItem(item.id);
          const group = new THREE.Group();
          group.position.set(item.x, item.y, item.z);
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
        outline.dispose();
        composer.dispose();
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

  useEffect(() => { runtimeRef.current?.loadInterior(design.interiorModelUrl); }, [design.interiorModelUrl, renderState]);

  useEffect(() => {
    runtimeRef.current?.wallMaterial.color.set(design.wallColor ?? "#e9e3da");
    runtimeRef.current?.sideMaterial.color.set(design.sideWallColor ?? design.wallColor ?? "#e9e3da");
  }, [design.wallColor, design.sideWallColor, renderState]);

  useEffect(() => {
    const runtime = runtimeRef.current;
    if (!runtime) return;
    runtime.rug.visible = (design.carpetMode ?? "rug") === "rug";
    runtime.carpet.visible = design.carpetMode === "full";
    runtime.carpetMaterial.color.set(design.carpetColor ?? "#b8aa96");
  }, [design.carpetMode, design.carpetColor, renderState]);

  useEffect(() => {
    runtimeRef.current?.resizeRoom(design.width, design.length, design.height ?? 2.8);
  }, [design.width, design.length, design.height, renderState]);

  useEffect(() => {
    const runtime = runtimeRef.current;
    if (!runtime) return;
    for (const item of design.items) {
      const group = runtime.groups.get(item.id);
      if (group) { group.position.set(item.x, item.y, item.z); group.rotation.y = item.rotation; }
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
      if (previewDesign) {
        next = previewDesign;
      } else if (shareId) {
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
      const starter = (): RoomDesign => {
        const picks: [string, number, number, number][] = [["sofa", 0, -0.85, 0], ["lounge-chair", -1.5, 0.15, 0.45], ["coffee-table", 0, 0.5, 0], ["potted-plant", 1.75, -1.15, 0]];
        return { ...emptyRoom, wallColor: "#d6ded5", sideWallColor: "#e5e5dc", items: picks.flatMap(([slug, x, z, rotation]) => { const itemAsset = initialAssetsById.get(slug); return itemAsset ? [{ ...makeItem(itemAsset, x, z), rotation }] : []; }) };
      };
      const room = next ?? (variant || shareId || params.has("design") ? emptyRoom : starter());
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
  }, [initialAssetsById, previewDesign]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const isSharedLink = params.has("share") || params.has("design");
    if (hydrated && !isSharedLink && !previewDesign) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(design)); } catch { /* The room is still editable. */ }
    }
  }, [design, hydrated, previewDesign]);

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
    setPanel("item");
  };

  const duplicateSelected = () => {
    if (!selectedItem || design.items.length >= roomItemLimit) return;
    const asset = assetsById.get(selectedItem.productVariantId ?? selectedItem.slug ?? ""); if (!asset) return;
    const copy = { ...makeItem(asset, Math.max(-design.width / 2 + 0.2, Math.min(design.width / 2 - 0.2, selectedItem.x + 0.6)), Math.max(-design.length / 2 + 0.2, Math.min(design.length / 2 - 0.2, selectedItem.z + 0.6))), rotation: selectedItem.rotation };
    setDesign((current) => ({ ...current, items: [...current.items, copy] })); setSelectedId(copy.id);
  };
  const showSuggestions = (tab: "similar" | "complementary") => {
    setSuggestionTab(tab); setPanel("item"); setReplacing(false);
    requestAnimationFrame(() => suggestionsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const swapSuggestion = (asset: ArAsset) => {
    if (!selectedItem || !selectedAsset) return;
    setSwapHistory((history) => ({ itemId: selectedItem.id, original: history?.itemId === selectedItem.id ? history.original : selectedItem, category: history?.itemId === selectedItem.id ? history.category : selectedAsset.category, swappedSlug: asset.slug }));
    setDesign((current) => ({ ...current, items: current.items.map((item) => item.id === selectedItem.id ? { ...item, slug: asset.slug, productVariantId: asset.variantId, name: asset.name } : item) }));
  };
  const undoSwap = () => {
    if (!swapHistory) return;
    setDesign((current) => ({ ...current, items: current.items.map((item) => item.id === swapHistory.itemId ? { ...item, slug: swapHistory.original.slug, productVariantId: swapHistory.original.productVariantId, name: swapHistory.original.name } : item) }));
    setSwapHistory(null);
  };
  const replaceSelected = (asset: ArAsset) => {
    if (!selectedId) return;
    setDesign((current) => ({ ...current, items: current.items.map((item) => item.id === selectedId ? { ...item, slug: asset.slug, productVariantId: asset.variantId, name: asset.name } : item) }));
    setReplacing(false); setPanel("item");
  };
  async function addSelectedToBag() {
    if (!selectedAsset?.variantId) return;
    try {
      const response = await fetch("/api/ar/catalog", { cache: "no-store" });
      if (!response.ok) throw new Error("Could not check availability. Please try again.");
      const rows = await response.json();
      if (!Array.isArray(rows)) throw new Error("Could not check availability. Please try again.");
      const current = catalogArAssets(rows).find((asset) => asset.variantId === selectedAsset.variantId);
      if (!current?.purchasable || !current.stockQuantity) throw new Error("This product is currently unavailable.");
      cart.addItem(current.variantId!, 1, current.stockQuantity);
      setNotice("Added to your bag.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not add this item to your bag.");
    }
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
      setPanel("item"); setReplacing(false);
      const floorHit = raycaster.intersectObject(runtime.floor)[0];
      if (!floorHit) return;
      dragRef.current = { id: group[0], pointerId: event.pointerId, xOffset: group[1].position.x - floorHit.point.x, zOffset: group[1].position.z - floorHit.point.z };
      runtime.controls.enabled = false;
      if (runtime.controls.domElement) runtime.controls.domElement.style.cursor = "grabbing";
      event.currentTarget.setPointerCapture(event.pointerId);
    } else { setSelectedId(null); setRotateOpen(false); setReplacing(false); setPanel((current) => current === "item" ? "add" : current); }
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

  function changeView(next: "dollhouse" | "top" | "side" | "side-left") {
    const runtime = runtimeRef.current;
    if (!runtime) return;
    const distance = Math.max(design.width, design.length) * 1.65;
    if (next === "top") runtime.camera.position.set(0, distance * 1.3, 0.01);
    else if (next === "side") runtime.camera.position.set(0, 3.2, distance * 1.4);
    else if (next === "side-left") runtime.camera.position.set(distance * 1.4, 3.2, 0);
    else runtime.camera.position.set(distance, distance * 1.1, distance);
    runtime.controls.target.set(0, next === "top" ? 0 : 0.7, 0);
    runtime.controls.update();
    setView(next);
  }

  function zoom(factor: number) {
    const runtime = runtimeRef.current;
    if (!runtime) return;
    const offset = runtime.camera.position.clone().sub(runtime.controls.target).multiplyScalar(factor);
    const distance = Math.max(runtime.controls.minDistance, Math.min(runtime.controls.maxDistance, offset.length()));
    runtime.camera.position.copy(runtime.controls.target).add(offset.setLength(distance));
    runtime.controls.update();
  }

  if (previewDesign) return <div className="relative h-full w-full bg-[#d8d6d2]" aria-hidden="true"><div ref={canvasRef} className="absolute inset-0" />{renderState === "failed" && <span className="absolute inset-0 grid place-items-center text-xs text-neutral-600">Preview unavailable</span>}</div>;

  return (
    <div className={`${homePageFont.className} min-h-screen bg-white text-[#222]`}>
      <header className="flex h-16 items-center justify-between gap-3 border-b border-[#e5e5e5] px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-4"><Link href={returnHref} aria-label="Back to rooms" className="rounded-full p-2 hover:bg-neutral-100"><ChevronLeft size={21} /></Link><span className="truncate text-sm font-semibold">My room design</span></div>
        <div className="flex items-center gap-2"><span className="hidden text-xs text-neutral-500 sm:block">{returnHref === "/" ? "Saved on this device" : "Room preset"}</span><button type="button" onClick={() => setPanel("summary")} className="rounded-full bg-[#f2f2f2] px-3 py-2 text-xs font-bold sm:px-4 sm:text-sm">Summary · ৳{total.toLocaleString()}</button><button type="button" onClick={() => void share()} disabled={!hydrated || sharing || !design.items.length} className="flex min-h-10 items-center gap-2 rounded-full bg-[#242424] px-4 text-sm font-semibold text-white disabled:opacity-40"><Share2 size={16}/><span className="hidden sm:inline">{sharing ? "Sharing…" : "Share design"}</span></button><Link href={returnHref} aria-label="Close planner" className="rounded-full p-2 hover:bg-neutral-100"><X size={20}/></Link></div>
      </header>
      <main>
        <div className="flex min-h-[calc(100vh-139px)] flex-col lg:h-[calc(100vh-139px)] lg:min-h-[600px] lg:flex-row">
          <aside className="flex w-full shrink-0 flex-col border-b border-neutral-200 bg-white lg:w-[360px] lg:border-b-0 lg:border-r xl:w-[410px]">
            <div className="flex border-b border-neutral-200 px-4">
              {([ ["add", "Add", Plus], ["list", "List", List], ["favorites", "Favourites", Heart] ] as const).map(([key, label, Icon]) => <button key={key} type="button" onClick={() => setPanel(key)} className={`flex flex-1 items-center justify-center gap-2 border-b-[3px] py-4 text-sm font-semibold ${panel === key ? "border-[#242424] text-[#222]" : "border-transparent text-neutral-500 hover:text-black"}`}><Icon size={18}/>{label}</button>)}
            </div>
            <div className="overflow-y-auto p-5 lg:flex-1">
              {(panel === "add" || panel === "favorites") && <>
                <h1 className="text-xl font-bold">{replacing ? "Choose a replacement" : panel === "favorites" ? "Your favourites" : "Make this space yours"}</h1>{replacing && <button type="button" onClick={() => { setReplacing(false); setPanel("item"); }} className="mt-2 text-sm font-semibold underline">Cancel replacement</button>}<p className="mt-1 text-sm text-neutral-500">Find furniture and add it to your room.</p>
                <label className="mt-5 flex items-center gap-3 rounded-full bg-[#f3f3f3] px-4"><Search size={19} className="text-neutral-600"/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search furniture" aria-label="Search furniture" className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none"/></label>
                <div className="mt-5 flex flex-wrap gap-2">{categories.map((item) => <button key={item} type="button" onClick={() => setCategory(item)} className={`rounded-full border px-4 py-2 text-xs font-semibold ${category === item ? "border-[#222] bg-[#222] text-white" : "border-transparent bg-[#f3f3f3] hover:bg-neutral-200"}`}>{item}</button>)}</div>
                <div className="mt-6 flex items-center justify-between border-t border-neutral-200 pt-4"><h2 className="text-sm font-bold">Furniture</h2><label className="text-xs text-neutral-500">Sort <select value={sort} onChange={(event) => setSort(event.target.value)} className="rounded-full bg-neutral-100 p-2"><option value="featured">Featured</option><option value="name">Name</option><option value="price">Price: low to high</option></select></label></div><label className="mt-3 block text-xs text-neutral-600">Width <select value={sizeFilter} onChange={(event) => setSizeFilter(event.target.value)} className="rounded-full bg-neutral-100 p-2"><option value="all">All sizes</option><option value="compact">Under 1 m</option><option value="wide">1 m and wider</option></select></label>
                <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-6 xl:grid-cols-3">{visibleAssets.map((asset) => <div key={asset.slug} className="group min-w-0 text-left"><div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg bg-[#f5f4f1]">{asset.image ? <img src={asset.image} alt="" className="h-full w-full object-contain"/> : modelViewerReady ? createElement("model-viewer", { src: getArAssetUrl(asset), loading: "lazy", "camera-orbit": "35deg 70deg auto", "shadow-intensity": "0.7", "interaction-prompt": "none", style: { width: "100%", height: "100%", pointerEvents: "none" }, "aria-hidden": true }) : <Box size={38} strokeWidth={1} className="text-neutral-400"/>}<button type="button" aria-label={`${favorites.includes(asset.slug) ? "Remove from" : "Add to"} favourites: ${asset.name}`} aria-pressed={favorites.includes(asset.slug)} onClick={() => toggleFavorite(asset.slug)} className="absolute right-2 top-2 rounded-full bg-white p-1.5"><Heart size={16} fill={favorites.includes(asset.slug) ? "#f15a22" : "none"}/></button><button type="button" aria-label={`${replacing ? "Replace with" : "Add"} ${asset.name} ${replacing ? "" : "to room"}`} onClick={() => replacing ? replaceSelected(asset) : addItem(asset)} disabled={!hydrated || design.items.length >= roomItemLimit} className="absolute bottom-2 right-2 grid h-8 w-8 place-items-center rounded-full bg-white shadow-sm hover:bg-[#f15a22] hover:text-white disabled:opacity-50"><Plus size={17}/></button></div><span className="mt-2 block text-[11px] font-semibold uppercase tracking-wide text-neutral-500">{asset.category}</span><span className="mt-1 block text-sm font-semibold leading-5">{asset.name}</span>{asset.price !== undefined ? <span className="mt-1 block text-sm font-bold">৳{asset.price.toLocaleString()}</span> : <span className="mt-1 block text-xs text-neutral-500">Sample model</span>}</div>)}</div>
                {!visibleAssets.length && <p className="py-8 text-sm text-neutral-500">No furniture found. Try another search or category.</p>}
              </>}
              {panel === "item" && selectedItem && <>
                <div className="flex items-center gap-4 border-b border-neutral-200 pb-4"><button type="button" aria-label="Close item options" onClick={() => { setPanel("add"); setSelectedId(null); }} className="grid h-10 w-10 place-items-center rounded-full border border-neutral-300 hover:bg-neutral-100"><X size={20}/></button><h2 className="flex-1 text-center text-lg font-bold">Item options</h2><span className="w-10"/></div>
                <div className="mt-5 grid grid-cols-[minmax(110px,42%)_1fr] gap-4">
                  <div><div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-[#f5f4f1]">{selectedPhotos.length ? <img src={selectedPhotos[photoIndex % selectedPhotos.length]} alt={`${selectedAsset?.name} product view ${photoIndex + 1}`} className="h-full w-full object-contain"/> : modelViewerReady && selectedAsset ? createElement("model-viewer", { src: getArAssetUrl(selectedAsset), loading: "lazy", "camera-orbit": "35deg 70deg auto", "interaction-prompt": "none", style: { width: "100%", height: "100%", pointerEvents: "none" }, "aria-hidden": true }) : <Box size={38} className="text-neutral-400"/>}{selectedPhotos.length > 1 && <><button type="button" aria-label="Previous product image" onClick={() => setPhotoIndex((index) => (index + selectedPhotos.length - 1) % selectedPhotos.length)} className="absolute left-1 grid h-8 w-8 place-items-center rounded-full bg-white shadow">‹</button><button type="button" aria-label="Next product image" onClick={() => setPhotoIndex((index) => (index + 1) % selectedPhotos.length)} className="absolute right-1 grid h-8 w-8 place-items-center rounded-full bg-white shadow">›</button></>}</div>{selectedPhotos.length > 1 && <div className="mt-2 flex gap-1">{selectedPhotos.map((photo, index) => <button key={photo} type="button" aria-label={`Show product image ${index + 1}`} aria-pressed={photoIndex === index} onClick={() => setPhotoIndex(index)} className={`h-12 w-12 overflow-hidden border-b-2 ${photoIndex === index ? "border-[#f15a22]" : "border-transparent"}`}><img src={photo} alt="" className="h-full w-full object-contain"/></button>)}</div>}</div>
                  <div className="min-w-0"><div className="flex items-start justify-between gap-2"><h3 className="text-lg font-bold leading-tight">{selectedAsset?.name ?? selectedItem.name ?? "Furniture"}</h3>{selectedAsset && <button type="button" aria-label={`${favorites.includes(selectedAsset.slug) ? "Remove from" : "Add to"} favourites`} aria-pressed={favorites.includes(selectedAsset.slug)} onClick={() => toggleFavorite(selectedAsset.slug)} className="rounded-full p-1 hover:bg-neutral-100"><Heart size={20} fill={favorites.includes(selectedAsset.slug) ? "#f15a22" : "none"}/></button>}</div><p className="mt-1 text-sm text-neutral-600">{selectedAsset?.description}</p>{selectedAsset && <p className="mt-2 text-xs text-neutral-500">{selectedAsset.dimensionsMm[0]} × {selectedAsset.dimensionsMm[1]} × {selectedAsset.dimensionsMm[2]} mm{selectedAsset.dimensionsVerified ? "" : " (approx.)"}</p>}<p className="mt-3 text-xl font-bold">{selectedAsset?.price ? `৳${selectedAsset.price.toLocaleString()}` : "Sample model"}</p>{selectedAsset?.productSlug && <Link href={`/products/${encodeURIComponent(selectedAsset.productSlug)}${selectedAsset.variantId ? `?variant=${encodeURIComponent(selectedAsset.variantId)}` : ""}`} className="mt-3 inline-block text-sm font-semibold text-[#d94c18] underline">Show product details</Link>}</div>
                </div>
                {selectedAsset?.variantId && <button type="button" onClick={() => void addSelectedToBag()} disabled={!selectedAsset.purchasable} className="mt-5 w-full rounded-full bg-[#f15a22] py-3 text-sm font-bold text-white transition-colors hover:bg-[#d74a15] disabled:cursor-not-allowed disabled:bg-neutral-300">{selectedAsset.purchasable ? "Add to bag" : "Currently unavailable"}</button>}
                {!selectedAsset?.variantId && <p className="mt-4 rounded-lg bg-neutral-100 p-3 text-sm text-neutral-600">This is a sample model for planning and is not available to buy.</p>}
                <div className="mt-5 border-t border-neutral-200 pt-4"><h4 className="text-sm font-bold">How to get it</h4>{selectedAsset?.productSlug ? <p className="mt-2 text-sm text-neutral-600">Delivery availability depends on your address. <Link href={`/products/${encodeURIComponent(selectedAsset.productSlug)}#delivery-care`} className="font-semibold underline">See delivery details</Link></p> : <p className="mt-2 text-sm text-neutral-500">Delivery and purchase options are unavailable for sample models.</p>}</div>
                {selectedVariants.length > 1 && <label className="mt-6 block border-t border-neutral-200 pt-5 text-sm font-bold">Choose an option<select value={selectedAsset?.variantId} onChange={(event) => { const variant = selectedVariants.find((asset) => asset.variantId === event.target.value); if (variant) replaceSelected(variant); }} className="mt-2 block w-full rounded-lg border border-neutral-300 bg-white p-3 text-sm font-normal">{selectedVariants.map((variant) => <option key={variant.slug} value={variant.variantId}>{variant.name}{variant.price ? ` · ৳${variant.price.toLocaleString()}` : ""}</option>)}</select></label>}
                <div ref={suggestionsRef} className="mt-6 scroll-mt-4 border-t border-neutral-200 pt-5"><div className="flex rounded-full bg-neutral-100 p-1" role="group" aria-label="Product suggestions">{([ ["similar", "Swap with similar"], ["complementary", "Goes well with"] ] as const).map(([tab, label]) => <button key={tab} type="button" aria-pressed={suggestionTab === tab} onClick={() => setSuggestionTab(tab)} className={`flex-1 rounded-full px-2 py-3 text-xs font-bold transition-colors ${suggestionTab === tab ? "bg-white shadow-sm" : "text-neutral-600 hover:text-black"}`}>{label}</button>)}</div>
                  {suggestionTab === "complementary" && <p className="mt-3 text-xs text-neutral-500">Explore other furniture for your room.</p>}
                  <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-6 xl:grid-cols-3">{suggestions.map((asset) => { const swapped = swapHistory?.itemId === selectedId && swapHistory.swappedSlug === asset.slug; return <div key={asset.slug} className="min-w-0"><div className="group relative flex aspect-square items-center justify-center overflow-hidden bg-[#f5f4f1]">{asset.image ? <img src={asset.image} alt="" className="h-full w-full object-contain"/> : modelViewerReady ? createElement("model-viewer", { src: getArAssetUrl(asset), loading: "lazy", "camera-orbit": "35deg 70deg auto", "interaction-prompt": "none", style: { width: "100%", height: "100%", pointerEvents: "none" }, "aria-hidden": true }) : <Box size={32} className="text-neutral-400"/>}{!swapped && <button type="button" aria-label={`${suggestionTab === "similar" ? "Swap with" : "Add"} ${asset.name}`} onClick={() => suggestionTab === "similar" ? swapSuggestion(asset) : addItem(asset)} disabled={suggestionTab === "complementary" && design.items.length >= roomItemLimit} className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/0 text-white transition-colors hover:bg-black/20 focus:bg-black/20 disabled:opacity-50"><span className="grid h-11 w-11 place-items-center rounded-full bg-neutral-900/80">{suggestionTab === "similar" ? <ArrowLeftRight size={19}/> : <Plus size={21}/>}</span><span className="rounded bg-neutral-900 px-2 py-1 text-xs font-semibold">{suggestionTab === "similar" ? "Swap products" : "Add to room"}</span></button>}</div>{swapped ? <div className="mt-2 text-center text-xs text-neutral-600"><p>Product swapped!</p><button type="button" onClick={undoSwap} className="mt-2 rounded-full border border-neutral-800 px-4 py-2 font-bold hover:bg-neutral-100">Undo</button></div> : <><p className="mt-2 text-xs font-bold">{asset.name}</p><p className="mt-1 text-xs text-neutral-600">{asset.category}</p><p className="mt-2 text-xs font-bold">{asset.price !== undefined ? `৳${asset.price.toLocaleString()}` : "Sample model"}</p></>}</div>; })}</div>{!suggestions.length && <p className="mt-5 text-sm text-neutral-500">No {suggestionTab === "similar" ? "similar products" : "other furniture"} available yet.</p>}
                </div>
              </>}
              {panel === "list" && <><h2 className="text-xl font-bold">Your room</h2><p className="mt-1 text-sm text-neutral-500">{design.items.length} items in your design</p>{!design.items.length && <p className="mt-6 text-sm text-neutral-500">Your room is empty. Add furniture to get started.</p>}<div className="mt-5 space-y-2">{design.items.map((item) => <button key={item.id} type="button" onClick={() => { setSelectedId(item.id); setPanel("item"); }} className={`flex w-full items-center justify-between rounded-xl border p-4 text-left text-sm font-semibold ${selectedId === item.id ? "border-[#f15a22] bg-orange-50" : "border-neutral-200 hover:bg-neutral-50"}`}><span>{assetsById.get(item.productVariantId ?? item.slug ?? "")?.name ?? item.name ?? "Furniture"}</span><span>→</span></button>)}</div></>}
              {panel === "summary" && <><h2 className="text-xl font-bold">Design summary</h2><p className="mt-2 text-sm text-neutral-500">{design.items.length} items in your room</p><div className="mt-5 space-y-3">{design.items.map((item) => { const asset = assetsById.get(item.productVariantId ?? item.slug ?? ""); return <div key={item.id} className="flex justify-between gap-3 border-b border-neutral-100 pb-3 text-sm"><span>{asset?.name ?? item.name ?? "Furniture"}</span><span>{asset?.price ? `৳${asset.price.toLocaleString()}` : "Sample"}</span></div>; })}</div><p className="mt-5 font-bold">Priced items: ৳{total.toLocaleString()}</p><p className="mt-2 text-xs text-neutral-500">Sample models have no price and are not included in this total.</p></>}
              {panel === "room" && <><h2 className="text-xl font-bold">Edit your room</h2><p className="mt-1 text-sm text-neutral-500">Drag the handles or enter your room dimensions.</p><RoomFloorPlan width={design.width} length={design.length} onChange={(dimensions) => setDesign((current) => ({ ...current, ...dimensions }))}/><div className="mt-5 grid grid-cols-2 gap-3"><RoomDimensionInput label="Width (m)" size={design.width} change={(width) => setDesign((current) => ({ ...current, width }))}/><RoomDimensionInput label="Length (m)" size={design.length} change={(length) => setDesign((current) => ({ ...current, length }))}/></div><label className="mt-4 block text-sm text-neutral-600">Ceiling height (m)<input type="number" min="2" max="4" step="0.1" value={design.height ?? 2.8} onChange={(event) => { const height = Number(event.target.value); if (height >= 2 && height <= 4) setDesign((current) => ({ ...current, height })); }} className="mt-1 block h-11 w-full border border-neutral-300 px-3"/></label><fieldset className="mt-6 border-t border-neutral-200 pt-5"><legend className="text-sm font-bold">Floor covering</legend><div className="mt-3 flex flex-wrap gap-2">{([ ["rug", "Rug"], ["full", "Full carpet"], ["none", "Wood floor"] ] as const).map(([mode, label]) => <button key={mode} type="button" aria-pressed={(design.carpetMode ?? "rug") === mode} onClick={() => setDesign((current) => ({ ...current, carpetMode: mode }))} className={`rounded-full border px-4 py-2 text-sm font-semibold ${(design.carpetMode ?? "rug") === mode ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-300 hover:bg-neutral-100"}`}>{label}</button>)}</div>{design.carpetMode === "full" && <label className="mt-4 flex items-center gap-3 text-sm font-semibold">Carpet colour <input type="color" value={design.carpetColor ?? "#b8aa96"} onChange={(event) => setDesign((current) => ({ ...current, carpetColor: event.target.value }))} className="h-10 w-14 cursor-pointer rounded border border-neutral-300 bg-white p-1"/></label>}</fieldset><button type="button" onClick={() => { setDesign(emptyRoom); setSelectedId(null); }} className="mt-6 rounded-full border border-neutral-300 px-4 py-3 text-sm font-semibold hover:bg-neutral-100">Reset room</button></>}
            </div>
          </aside>
          <section className="relative min-h-[510px] flex-1 overflow-hidden bg-[#d8d6d2] lg:min-h-0" aria-label="Interactive 3D room">
            <div ref={canvasRef} className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing" onPointerDownCapture={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onLostPointerCapture={onPointerUp}/>
            {renderState !== "ready" && <div role="status" className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-neutral-600">{renderState === "failed" ? "3D rendering is unavailable on this device." : "Loading your room…"}</div>}
            <div className="pointer-events-none absolute left-4 top-4 rounded-full bg-white/90 px-4 py-2 text-xs text-neutral-600 shadow-sm">Drag furniture to move · Drag the room to rotate</div>
            <div className="absolute right-4 top-4 flex flex-col overflow-hidden rounded-full bg-white shadow-sm"><button type="button" aria-label="Zoom in" onClick={() => zoom(0.8)} className="p-3 hover:bg-neutral-100"><Plus size={18}/></button><button type="button" aria-label="Zoom out" onClick={() => zoom(1.25)} className="border-t border-neutral-100 p-3 hover:bg-neutral-100"><Minus size={18}/></button></div>
            {selectedItem && <div ref={toolbarRef} className="absolute z-10 flex max-w-[calc(100%-1rem)] -translate-x-1/2 -translate-y-full flex-col items-center gap-2" style={{ visibility: "hidden" }}>
              {rotateOpen && <div className="flex items-center gap-3 rounded-full bg-[#242424] px-4 py-2 text-white shadow-lg"><label className="text-xs" htmlFor="room-rotation">Rotation</label><input id="room-rotation" aria-label="Rotation angle" type="range" min="-180" max="180" step="1" value={Math.round((((selectedItem.rotation * 180 / Math.PI) % 360) + 540) % 360 - 180)} onChange={(event) => updateSelected({ rotation: Number(event.target.value) * Math.PI / 180 })} className="w-28 accent-white sm:w-40"/><output className="w-10 text-right text-xs">{Math.round((((selectedItem.rotation * 180 / Math.PI) % 360) + 540) % 360 - 180)}°</output></div>}
              <div className="flex max-w-full items-center overflow-x-auto rounded-full bg-[#242424] p-1 text-white shadow-lg"><button type="button" onClick={() => setRotateOpen((current) => !current)} aria-pressed={rotateOpen} className="flex shrink-0 flex-col items-center gap-1 rounded-xl px-3 py-2 text-xs transition-colors hover:bg-white/15"><RotateCw size={19}/>Rotate</button><button type="button" onClick={() => showSuggestions("similar")} className="flex shrink-0 flex-col items-center gap-1 rounded-xl px-3 py-2 text-xs transition-colors hover:bg-white/15"><ArrowLeftRight size={19}/>Swap</button><button type="button" onClick={() => showSuggestions("complementary")} className="flex shrink-0 flex-col items-center gap-1 rounded-xl px-3 py-2 text-xs transition-colors hover:bg-white/15"><Box size={19}/>Goes with</button><button type="button" onClick={duplicateSelected} disabled={design.items.length >= roomItemLimit} className="flex shrink-0 flex-col items-center gap-1 rounded-xl px-3 py-2 text-xs transition-colors hover:bg-white/15 disabled:opacity-40"><Copy size={19}/>Copy</button><button type="button" onClick={() => { removeSelected(); setPanel("add"); }} className="flex shrink-0 flex-col items-center gap-1 rounded-xl px-3 py-2 text-xs transition-colors hover:bg-white/15"><Trash2 size={19}/>Remove</button></div>
            </div>}
            {showMeasurements && <div className="pointer-events-none absolute bottom-24 left-1/2 -translate-x-1/2 rounded-full bg-white/95 px-4 py-2 text-sm font-semibold shadow">Room: {design.width} m × {design.length} m{selectedAsset ? ` · ${selectedAsset.name}: ${(selectedAsset.dimensionsMm[0] / 1000).toFixed(2)} × ${(selectedAsset.dimensionsMm[2] / 1000).toFixed(2)} m${selectedAsset.dimensionsVerified ? "" : " (approx.)"}` : ""}</div>}
            {showColors && <div className="absolute bottom-24 right-4 w-64 rounded-2xl bg-white p-4 shadow-lg"><div className="flex items-center justify-between"><h2 className="text-sm font-bold">Wall colour</h2><button type="button" aria-label="Close wall colours" onClick={() => setShowColors(false)}><X size={18}/></button></div><div className="mt-3 flex gap-2 text-xs"><button type="button" onClick={() => setWallTarget("back")} className={`rounded-full px-3 py-2 ${wallTarget === "back" ? "bg-neutral-900 text-white" : "bg-neutral-100"}`}>Door wall</button><button type="button" onClick={() => setWallTarget("side")} className={`rounded-full px-3 py-2 ${wallTarget === "side" ? "bg-neutral-900 text-white" : "bg-neutral-100"}`}>Window wall</button></div><div className="mt-4 grid grid-cols-6 gap-2">{["#e9e3da", "#ffffff", "#d4d0c8", "#bcb4a5", "#c8b8a1", "#a99e8e", "#8e8275", "#75665b", "#604238", "#49302a", "#8b9a86", "#73858c"].map((color) => <button key={color} type="button" aria-label={`Set wall colour ${color}`} aria-pressed={(wallTarget === "back" ? design.wallColor ?? "#e9e3da" : design.sideWallColor ?? design.wallColor ?? "#e9e3da") === color} onClick={() => setDesign((current) => wallTarget === "back" ? { ...current, wallColor: color } : { ...current, sideWallColor: color })} style={{ backgroundColor: color }} className={`h-8 w-8 rounded-full border border-neutral-300 ${(wallTarget === "back" ? design.wallColor ?? "#e9e3da" : design.sideWallColor ?? design.wallColor ?? "#e9e3da") === color ? "ring-2 ring-black ring-offset-2" : ""}`}/>)}</div></div>}
            <div className="absolute bottom-4 left-1/2 flex max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-full bg-white p-1.5 shadow-lg">{([ ["dollhouse", "Dollhouse", Box], ["top", "Top view", Grid2X2], ["side", "Front", Box], ["side-left", "Side", Box] ] as const).map(([key, label, Icon]) => <button key={key} type="button" onClick={() => changeView(key)} className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-3 text-xs font-semibold sm:text-sm ${view === key ? "bg-neutral-200" : "hover:bg-neutral-100"}`}><Icon size={18}/>{label}</button>)}<span className="mx-1 h-7 w-px bg-neutral-200"/><button type="button" onClick={() => setShowColors((current) => !current)} className="shrink-0 rounded-full px-3 py-3 text-xs font-semibold hover:bg-neutral-100 sm:text-sm">Wall colour</button><button type="button" onClick={() => setShowMeasurements((current) => !current)} className="shrink-0 rounded-full px-3 py-3 text-xs font-semibold hover:bg-neutral-100 sm:text-sm">Measure</button><button type="button" onClick={() => setPanel("room")} className="shrink-0 rounded-full px-4 py-3 text-xs font-semibold hover:bg-neutral-100 sm:text-sm">Edit room</button></div>
          </section>
        </div>
        <div className="mx-auto max-w-[1500px] px-4 pb-10 sm:px-8">
          {!!unavailableItems.length && <p role="status" className="mt-4 text-sm text-red-700">{unavailableItems.length} room item(s) could not be loaded.</p>}
          {shareLink && <label className="mt-4 block text-sm font-semibold">Share link<input readOnly value={shareLink} onFocus={(event) => event.currentTarget.select()} className="mt-1 min-h-11 w-full border border-neutral-300 px-3 font-normal"/><span className="mt-1 block font-normal text-neutral-500">Anyone with the link can view this layout.</span></label>}
        </div>
        {notice && <p role="status" className="fixed bottom-5 left-1/2 z-50 max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-lg bg-[#24231f] px-5 py-3 text-sm text-white shadow-lg">{notice}</p>}
      </main>
    </div>
  );
}
