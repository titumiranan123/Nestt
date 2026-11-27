import type { ArAsset } from "./ar-assets";
import type { RoomDesign } from "./ar-room-design";

type Footprint = { left: number; right: number; back: number; front: number };
type FitAsset = ArAsset & { variantId: string; productSlug: string; price: number };
export type FitPlacement = { x: number; z: number; rotation: number };
export type RoomFit = { asset: FitAsset; placement: FitPlacement };
export type RoomFitPreferences = { roomOptionId: string; budget: number | null; ceiling: number; clearance: number };

const epsilon = 1e-8;
const rotations = [0, Math.PI / 2];
const recommendationLimit = 6;

function footprint(asset: ArAsset, { x, z, rotation }: FitPlacement): Footprint {
  const [width, , depth] = asset.dimensionsMm;
  const cosine = Math.abs(Math.cos(rotation));
  const sine = Math.abs(Math.sin(rotation));
  const halfWidth = (width * cosine + depth * sine) / 2000;
  const halfDepth = (width * sine + depth * cosine) / 2000;
  return { left: x - halfWidth, right: x + halfWidth, back: z - halfDepth, front: z + halfDepth };
}

function candidateCenters(min: number, max: number, edges: number[]) {
  const nearestZero = Math.min(max, Math.max(min, 0));
  return [...new Set([nearestZero, min, max, ...edges.filter((edge) => edge >= min && edge <= max)])]
    .sort((a, b) => Math.abs(a) - Math.abs(b) || a - b);
}

function findPlacement(room: RoomDesign, asset: ArAsset, obstacles: Footprint[], clearance: number): FitPlacement | null {
  for (const rotation of rotations) {
    const size = footprint(asset, { x: 0, z: 0, rotation });
    const maxX = room.width / 2 - size.right - clearance;
    const maxZ = room.length / 2 - size.front - clearance;
    if (maxX < -epsilon || maxZ < -epsilon) continue;

    // Each expanded rectangle is a forbidden region for the candidate's center.
    const blocked = obstacles.map(({ left, right, back, front }) => ({
      left: left - size.right - clearance,
      right: right + size.right + clearance,
      back: back - size.front - clearance,
      front: front + size.front + clearance,
    }));
    const boundX = Math.max(maxX, 0);
    const boundZ = Math.max(maxZ, 0);
    for (const x of candidateCenters(-boundX, boundX, blocked.flatMap(({ left, right }) => [left, right]))) {
      const nearby = blocked.filter(({ left, right }) => x > left + epsilon && x < right - epsilon);
      const z = candidateCenters(-boundZ, boundZ, nearby.flatMap(({ back, front }) => [back, front]))
        .find((value) => nearby.every(({ back, front }) => value <= back + epsilon || value >= front - epsilon));
      if (z !== undefined) return { x, z, rotation };
    }
  }
  return null;
}

export function findRoomFits(room: RoomDesign, assets: Map<string, ArAsset>, preferences: RoomFitPreferences) {
  const obstacles: Footprint[] = [];
  const unknownItems: string[] = [];
  for (const item of room.items) {
    const asset = assets.get(item.productVariantId ?? item.slug ?? "");
    if (asset?.placement === "floor" && asset.dimensionsVerified) obstacles.push(footprint(asset, item));
    else unknownItems.push(asset?.name || item.name || "Furniture");
  }

  const fits: RoomFit[] = [];
  if (unknownItems.length) return { fits, unknownItems };

  const candidates = [...assets.values()].filter((asset): asset is FitAsset =>
    asset.placement === "floor" && asset.dimensionsVerified === true && asset.purchasable === true &&
    !!asset.variantId && !!asset.productSlug && typeof asset.price === "number" && Number.isFinite(asset.price) && asset.price > 0 &&
    (preferences.budget === null || asset.price <= preferences.budget) &&
    asset.dimensionsMm[1] / 1000 <= preferences.ceiling + epsilon &&
    asset.roomOptionIds?.includes(preferences.roomOptionId) === true);
  candidates.sort((a, b) => a.price - b.price || a.slug.localeCompare(b.slug));

  const products = new Set<string>();
  for (const asset of candidates) {
    if (products.has(asset.productSlug)) continue;
    const placement = findPlacement(room, asset, obstacles, preferences.clearance);
    if (!placement) continue;
    products.add(asset.productSlug);
    fits.push({ asset, placement });
    if (fits.length >= recommendationLimit) break;
  }
  return { fits, unknownItems };
}
