import * as Keychain from 'react-native-keychain';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL, WEB_BASE_URL } from '../config';
import type { ARProduct } from '../catalog/ar-products';
import type { RoomLayout } from '../storage/local-designs';

type Session = { accessToken: string; refreshToken: string; expiresIn?: number; user?: { id: string; name: string; email?: string | null } };
let accessToken: string | null = null;
const deviceStorageKey = 'nestt.api.device.v1';
const deviceHeader = 'x-nestt-device';
const devicePattern = /^[0-9a-f-]{36}\.\d{10}\.[0-9a-f]{64}$/;
let storedDevice: Promise<string | null> | undefined;

class ApiResponseError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

async function fetchBackend(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  const sentDevice = await (storedDevice ??= AsyncStorage.getItem(deviceStorageKey).catch(() => null));
  if (sentDevice && devicePattern.test(sentDevice)) headers.set(deviceHeader, sentDevice);
  const response = await fetch(`${API_BASE_URL.replace(/\/$/, '')}${path}`, { ...init, headers });
  const issued = response.headers.get(deviceHeader);
  if (issued && devicePattern.test(issued) && await storedDevice === sentDevice) {
    storedDevice = Promise.resolve(issued);
    await AsyncStorage.setItem(deviceStorageKey, issued).catch(() => undefined);
  }
  return response;
}

async function request<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (init.body) headers.set('Content-Type', 'application/json');
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
  let response: Response;
  try { response = await fetchBackend(path, { ...init, headers }); }
  catch { throw new Error(`Nestt API is unreachable at ${API_BASE_URL}. Set the API host in src/config.ts.`); }
  if (response.status === 401 && retry && path !== '/auth/token/refresh') {
    const session = await Keychain.getGenericPassword({ service: 'com.nestt.roomar.session' });
    if (session) {
      const refreshed = await fetchBackend('/auth/token/refresh', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken: session.password }),
      });
      if (refreshed.ok) {
        const tokens = await refreshed.json() as Omit<Session, 'user'>;
        accessToken = tokens.accessToken;
        await Keychain.setGenericPassword('refresh', tokens.refreshToken, { service: 'com.nestt.roomar.session', accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
        return request<T>(path, init, false);
      }
      if ([400, 401, 403].includes(refreshed.status)) await signOut();
      else response = refreshed;
    }
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { message?: string | string[] } | null;
    const message = Array.isArray(body?.message) ? body.message.join('\n') : body?.message;
    throw new ApiResponseError(response.status, message || `Request failed (${response.status})`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export async function restoreSession(): Promise<Session | null> {
  const saved = await Keychain.getGenericPassword({ service: 'com.nestt.roomar.session' });
  if (!saved) return null;
  try {
    const tokens = await request<Omit<Session, 'user'>>('/auth/token/refresh', { method: 'POST', body: JSON.stringify({ refreshToken: saved.password }) }, false);
    accessToken = tokens.accessToken;
    await Keychain.setGenericPassword('refresh', tokens.refreshToken, { service: 'com.nestt.roomar.session', accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
    const user = await request<Session['user']>('/auth/me');
    return { ...tokens, user: user ?? undefined };
  } catch (error) {
    if (error instanceof ApiResponseError && [400, 401, 403].includes(error.status)) await signOut();
    return null;
  }
}

export async function signIn(email: string, password: string): Promise<Session> {
  const session = await request<Session>('/auth/email/login', { method: 'POST', body: JSON.stringify({ email, password }) }, false);
  accessToken = session.accessToken;
  await Keychain.setGenericPassword('refresh', session.refreshToken, { service: 'com.nestt.roomar.session', accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
  return session;
}

export async function signUp(email: string, password: string) {
  return request<{ message: string }>('/auth/email/signup', { method: 'POST', body: JSON.stringify({ email, password }) }, false);
}

export async function verifyEmail(email: string, code: string, password: string) {
  return request<{ user: Session['user'] }>('/auth/email/verify', { method: 'POST', body: JSON.stringify({ email, code, password }) }, false);
}

export async function signOut() {
  const saved = await Keychain.getGenericPassword({ service: 'com.nestt.roomar.session' });
  if (saved) await fetchBackend('/auth/logout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken: saved.password }) }).catch(() => undefined);
  accessToken = null;
  await Keychain.resetGenericPassword({ service: 'com.nestt.roomar.session' });
}

export type ARDesignRoom = RoomLayout;
export type SavedARDesign = { id?: string; shareId?: string; title: string; room: ARDesignRoom; shareEnabled?: boolean; editToken?: string; createdAt?: string; updatedAt?: string };

export const fetchARCatalog = (signal?: AbortSignal) => request<Array<{
  variantId: string; sku: string; name: string; variantName: string; category: string; categorySlug: string;
  price: string; inStock: boolean; image: string | null; modelUrl: string;
  dimensionsMm: [number, number, number]; placement: 'floor' | 'wall';
}>>('/ar/catalog', { signal }, false);

function resolveARMedia(value?: string | null) {
  if (!value) return;
  const url = value.trim();
  if (/^\/media\/models\//.test(url)) return `${API_BASE_URL.replace(/\/$/, '')}${url}`;
  const local = url.match(/^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(\/assets\/.*)$/i);
  const path = local?.[1] ?? url;
  if (/^\/(?!\/)/.test(path)) return `${WEB_BASE_URL.replace(/\/$/, '')}${path}`;
  if (/^https?:\/\/[^/\s]+\//i.test(path)) return path;
}

export function mapCatalogToARProducts(rows: Awaited<ReturnType<typeof fetchARCatalog>>): ARProduct[] {
  return rows.flatMap((row) => {
    const modelUrl = resolveARMedia(row.modelUrl);
    if (!modelUrl || (row.placement !== 'floor' && row.placement !== 'wall') ||
      !Array.isArray(row.dimensionsMm) || row.dimensionsMm.length !== 3 ||
      !row.dimensionsMm.every((value) => Number.isFinite(value) && value > 0)) return [];
    return [{
      id: row.variantId, variantId: row.variantId, sku: row.sku, slug: row.variantId,
      name: `${row.name} · ${row.variantName}`, category: row.category, categorySlug: row.categorySlug, description: row.variantName,
      dimensionsMm: row.dimensionsMm, placement: row.placement, floorOffsetMeters: 0, modelUrl, source: { uri: modelUrl },
      scale: [1, 1, 1], color: '#d8cec0', glyph: '▰', price: row.price, inStock: row.inStock, image: resolveARMedia(row.image),
    }];
  });
}

export const addCartItem = (variantId: string, quantity = 1) => request('/cart/items', { method: 'POST', body: JSON.stringify({ variantId, quantity }) });
export const getCart = () => request<Array<{ quantity: number; variant: { id: string; sku: string; name: string; price: string; stockQuantity: number; product: { name: string } } }>>('/cart');
export const updateCartItem = (variantId: string, quantity: number) => request(`/cart/items/${variantId}`, { method: 'PATCH', body: JSON.stringify({ quantity }) });
export const removeCartItem = (variantId: string) => request(`/cart/items/${variantId}`, { method: 'DELETE' });
export const placeOrder = (items: Array<{ variantId: string; quantity: number }>, shippingAddress: { name: string; phone: string; region: string; city: string; area: string; address: string; postalCode?: string }) => request<{ id: string; orderCode: string }>('/orders', { method: 'POST', body: JSON.stringify({ items, shippingAddress, billingSameAsShipping: true }) });
export const saveARDesign = (title: string, room: ARDesignRoom, shareEnabled = false, signal?: AbortSignal) => request<SavedARDesign>('/ar/designs', { method: 'POST', body: JSON.stringify({ title, room, shareEnabled }), signal });
export const updateARDesign = (id: string, editToken: string, title: string, room: ARDesignRoom) => request<SavedARDesign>(`/ar/designs/${id}`, { method: 'PATCH', headers: { 'X-Design-Edit-Token': editToken }, body: JSON.stringify({ title, room }) });
export const listMyDesigns = () => request<SavedARDesign[]>('/ar/designs/mine');
export const getSharedDesign = (shareId: string, signal?: AbortSignal) => request<SavedARDesign>(`/ar/designs/share/${encodeURIComponent(shareId)}`, { signal }, false);
