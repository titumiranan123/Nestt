import { parseARLink, readSharedRoom } from '../src/share/ar-link';

const site = 'https://nestt.example';
const variantId = '39d62740-b36c-4d79-859c-63500867e307';

test('opens the exact variant from the website, QR handoff, and legacy sample link', () => {
  expect(parseARLink(`${site}/ar/${variantId}`, site)).toEqual({ kind: 'product', slug: variantId });
  expect(parseARLink(`nestt://ar?asset=${variantId}`, site)).toEqual({ kind: 'product', slug: variantId });
  expect(parseARLink('nestt:///ar/coffee-table', site)).toEqual({ kind: 'product', slug: 'coffee-table' });
  expect(parseARLink('https://unrelated.example/ar/coffee-table', site)).toBeNull();
  expect(parseARLink(`${site}/ar?preview=coffee-table`, site)).toBeNull();
});

test('opens both short and offline room links and retains product variant IDs', () => {
  const item = { id: 'item-1', productVariantId: variantId, x: 0.4, y: 0, z: -0.7, rotation: 0.8 };
  const room = { width: 6, length: 4.5, items: [item] };
  const design = JSON.stringify(room);
  expect(parseARLink(`nestt://room-planner?design=${encodeURIComponent(design)}`, site)).toMatchObject({ kind: 'room', design });
  expect(parseARLink(`${site}/room-planner?share=example_-1`, site)).toMatchObject({ kind: 'room', shareId: 'example_-1' });
  expect(readSharedRoom({ ...room, items: [item, item, { ...item, id: 'invalid', x: 101 }] })).toEqual(room);
});
