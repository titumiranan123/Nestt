import assert from "node:assert/strict";
import test from "node:test";
import { findRoomFits } from "../lib/room-fit.ts";

const living = { roomOptionId: "living", budget: 100, ceiling: 2.8, clearance: 0.3 };
const asset = (id, fields = {}) => ({
  slug: id, variantId: id, productSlug: id, name: id, price: 50,
  dimensionsMm: [800, 700, 800], placement: "floor", dimensionsVerified: true,
  purchasable: true, roomOptionIds: ["living"], ...fields,
});
const map = (...assets) => new Map(assets.map((value) => [value.slug, value]));
const room = (width, length, items = []) => ({ width, length, items });
const placed = (id, rotation = 0, x = 0, z = 0) =>
  ({ id, productVariantId: id, x, y: 0, z, rotation });

test("filters by exact room option, strict budget, ceiling, purchasability and verified floor dimensions", () => {
  const catalog = map(asset("inside-budget", { price: 100 }), asset("over-budget", { price: 100.01 }),
    asset("different-room", { roomOptionIds: ["office"] }), asset("tall", { dimensionsMm: [700, 2801, 700] }),
    asset("unverified", { dimensionsVerified: false }), asset("not-purchasable", { purchasable: false }),
    asset("wall", { placement: "wall" }));
  assert.deepEqual(findRoomFits(room(3, 3), catalog, living).fits.map(({ asset }) => asset.slug), ["inside-budget"]);
});

test("uses a quarter turn when only the rotated footprint fits and accepts an exact clearance boundary", () => {
  const catalog = map(asset("wide", { dimensionsMm: [2800, 700, 1000] }));
  const { fits } = findRoomFits(room(1.6, 3.4), catalog, living);
  assert.equal(fits.length, 1);
  assert.deepEqual(fits[0].placement, { x: 0, z: 0, rotation: Math.PI / 2 });
  assert.equal(findRoomFits(room(1.59, 3.4), catalog, living).fits.length, 0);
});

test("respects rotated existing furniture and rechecks when the layout changes", () => {
  const catalog = map(asset("candidate"), asset("obstacle", { dimensionsMm: [1800, 500, 800], purchasable: false }));
  const plan = room(4.8, 4.8, [placed("obstacle", Math.PI / 4)]);
  const placement = findRoomFits(plan, catalog, living).fits[0]?.placement;
  assert.ok(placement);
  const rotatedHalf = (1800 + 800) / Math.SQRT2 / 2000;
  assert.ok(Math.abs(placement.x) + 1e-8 >= rotatedHalf + 0.4 + 0.3 ||
    Math.abs(placement.z) + 1e-8 >= rotatedHalf + 0.4 + 0.3);
  assert.equal(findRoomFits(room(2.8, 2.8, plan.items), catalog, living).fits.length, 0);
});

test("withholds fits if a placed item has no verified footprint", () => {
  const result = findRoomFits(room(5, 5, [placed("unknown")]), map(asset("candidate")),
    { ...living, budget: null });
  assert.deepEqual(result, { fits: [], unknownItems: ["Furniture"] });
});

test("selects at most six distinct products, including a smaller variant when a cheaper one cannot fit", () => {
  const catalog = map(asset("oversized", { productSlug: "chair", price: 1, dimensionsMm: [7000, 500, 7000] }),
    asset("small", { productSlug: "chair", price: 5 }), asset("duplicate", { productSlug: "chair", price: 6 }),
    ...Array.from({ length: 7 }, (_, index) => asset(`other-${index}`)));
  const names = findRoomFits(room(4, 4), catalog, living).fits.map(({ asset }) => asset.slug);
  assert.deepEqual(names, ["small", "other-0", "other-1", "other-2", "other-3", "other-4"]);
});
