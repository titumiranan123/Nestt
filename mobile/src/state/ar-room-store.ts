import { useSyncExternalStore } from 'react';
import type { Viro3DPoint } from '@reactvision/react-viro/dist/components/Types/ViroUtils';
import { getARProduct } from '../catalog/ar-products';
import type { RoomLayout } from '../storage/local-designs';

type Item = { instanceId: string; productId: string; position: Viro3DPoint; rotationY: number };
type Tracking = 'initializing' | 'normal' | 'limited' | 'unavailable';
type Room = { items: Item[]; width: number; length: number; selectedId: string | null; planeFound: boolean; planeSelected: boolean; tracking: Tracking; loadingModels: string[]; failedModels: string[] };
const fresh = (): Room => ({ items: [], width: 5, length: 4, selectedId: null, planeFound: false, planeSelected: false, tracking: 'initializing', loadingModels: [], failedModels: [] });
let room = fresh();
const listeners = new Set<() => void>();
function update(patch: Partial<Room>) { room = { ...room, ...patch }; listeners.forEach((listener) => listener()); }
function itemFor(productId: string, index = 0): Item { return { instanceId: `${productId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, productId, position: [index * 0.8, 0, 0], rotationY: 0 }; }
export function useARRoom() { return useSyncExternalStore((listener) => { listeners.add(listener); return () => listeners.delete(listener); }, () => room, () => room); }
export function beginRoom(productId: string) { const item = itemFor(productId); room = fresh(); update({ items: [item], selectedId: item.instanceId }); }
export function beginRoomFromDesign(layout: RoomLayout) {
  const items = layout.items.flatMap((saved) => { const product = getARProduct(saved.productVariantId ?? saved.slug ?? ''); return product?.placement === 'floor' ? [{ instanceId: saved.id, productId: product.id, position: [saved.x, saved.y, saved.z] as Viro3DPoint, rotationY: saved.rotation }] : []; });
  room = fresh(); update({ items, selectedId: items[0]?.instanceId ?? null, width: layout.width, length: layout.length });
}
export function chooseFurniture(productId: string) {
  if (getARProduct(productId)?.placement !== 'floor') return;
  const item = itemFor(productId, room.planeSelected ? room.items.length : 0);
  update({ items: room.planeSelected ? [...room.items, item] : [item], selectedId: item.instanceId, failedModels: [] });
}
export function selectRoomItem(id: string | null) { update({ selectedId: id }); }
export function setPlaneFound(found: boolean) { if (room.planeFound !== found) update({ planeFound: found }); }
export function setPlaneSelected(selected: boolean) { update({ planeSelected: selected }); }
export function setTracking(value: Tracking) { if (room.tracking !== value) update({ tracking: value }); }
export function resetARTracking() { update({ planeFound: false, planeSelected: false, tracking: 'initializing', loadingModels: [], failedModels: [] }); }
export function setRoomItemPosition(id: string, position: Viro3DPoint) { if (room.planeSelected && room.tracking === 'normal') update({ items: room.items.map((item) => item.instanceId === id ? { ...item, position } : item) }); }
export function rotateSelectedItem(direction: -1 | 1) { update({ items: room.items.map((item) => item.instanceId === room.selectedId ? { ...item, rotationY: (item.rotationY + direction * 15) % 360 } : item) }); }
export function removeSelectedItem() { const id = room.selectedId; const items = room.items.filter((item) => item.instanceId !== id); update({ items, selectedId: items.at(-1)?.instanceId ?? null, loadingModels: room.loadingModels.filter((value) => value !== id), failedModels: room.failedModels.filter((value) => value !== id) }); }
export function setModelLoading(id: string, loading: boolean) { if (!room.items.some((item) => item.instanceId === id)) return; update({ loadingModels: loading ? [...new Set([...room.loadingModels, id])] : room.loadingModels.filter((value) => value !== id), failedModels: loading ? room.failedModels.filter((value) => value !== id) : room.failedModels }); }
export function setModelFailed(id: string) { if (room.items.some((item) => item.instanceId === id)) update({ loadingModels: room.loadingModels.filter((value) => value !== id), failedModels: [...new Set([...room.failedModels, id])] }); }
