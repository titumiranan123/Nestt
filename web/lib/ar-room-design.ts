export type PlacedItem = { id: string; slug?: string; productVariantId?: string; name?: string; x: number; y: number; z: number; rotation: number };
export type RoomDesign = { width: number; length: number; wallColor?: string; sideWallColor?: string; height?: number; interiorModelUrl?: string; carpetMode?: "rug" | "full" | "none"; carpetColor?: string; items: PlacedItem[] };

export const roomItemLimit = 50;
export const emptyRoom: RoomDesign = { width: 5, length: 4, items: [] };
const variantIdPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const roomSize = (value: number) => Math.max(1, Math.min(8, value));

function parseRoom(value: unknown): RoomDesign | null {
  if (!value || typeof value !== "object") return null;
  const room = value as Partial<RoomDesign>;
  if (typeof room.width !== "number" || !Number.isFinite(room.width) ||
    typeof room.length !== "number" || !Number.isFinite(room.length) || !Array.isArray(room.items)) return null;

  const items: PlacedItem[] = [];
  const ids = new Set<string>();
  for (const item of room.items.slice(0, roomItemLimit)) {
    if (!item || typeof item.id !== "string" || !item.id || item.id.length > 80 || ids.has(item.id) ||
      ![item.x, item.y ?? 0, item.z, item.rotation].every((value) => Number.isFinite(value) && Math.abs(value) <= 3600) ||
      Math.abs(item.x) > 100 || Math.abs(item.y ?? 0) > 10 || Math.abs(item.z) > 100) continue;

    const slug = typeof item.slug === "string" && /^[a-z0-9-]{1,120}$/i.test(item.slug) ? item.slug : undefined;
    const productVariantId = typeof item.productVariantId === "string" && variantIdPattern.test(item.productVariantId) ? item.productVariantId : undefined;
    if (!slug && !productVariantId) continue;
    const name = typeof item.name === "string" ? item.name.slice(0, 255) : undefined;
    ids.add(item.id);
    items.push({ id: item.id, slug, productVariantId, name, x: item.x, y: item.y ?? 0, z: item.z, rotation: item.rotation });
  }
  const interiorModelUrl = typeof room.interiorModelUrl === "string" && room.interiorModelUrl.length <= 1000 && (/^\/(?!\/)/.test(room.interiorModelUrl) || /^https?:\/\//i.test(room.interiorModelUrl)) ? room.interiorModelUrl : undefined;
  return { interiorModelUrl, width: roomSize(room.width), length: roomSize(room.length), wallColor: typeof room.wallColor === "string" && /^#[0-9a-f]{6}$/i.test(room.wallColor) ? room.wallColor : undefined, sideWallColor: typeof room.sideWallColor === "string" && /^#[0-9a-f]{6}$/i.test(room.sideWallColor) ? room.sideWallColor : undefined, carpetMode: room.carpetMode === "full" || room.carpetMode === "none" || room.carpetMode === "rug" ? room.carpetMode : undefined, carpetColor: typeof room.carpetColor === "string" && /^#[0-9a-f]{6}$/i.test(room.carpetColor) ? room.carpetColor : undefined, height: typeof room.height === "number" && Number.isFinite(room.height) ? Math.max(2, Math.min(4, room.height)) : undefined, items };
}

export function decodeRoomDesign(value: unknown): RoomDesign | null {
  if (typeof value !== "string") return parseRoom(value);
  try {
    if (value.trimStart().startsWith("{")) return parseRoom(JSON.parse(value));
    const base64 = value.replaceAll("-", "+").replaceAll("_", "/");
    const bytes = Uint8Array.from(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")), (character) => character.charCodeAt(0));
    return parseRoom(JSON.parse(new TextDecoder().decode(bytes)));
  } catch {
    return null;
  }
}
