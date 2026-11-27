import type { RoomLayout } from '../storage/local-designs';

export type ARLink = { kind: 'product'; slug: string } | { kind: 'room'; shareId?: string; design?: string };

export function parseARLink(rawUrl: string, site: string): ARLink | null {
  try {
    // React Native's URL polyfill exposes hostname and pathname for HTTP(S) URLs only.
    const appLink = /^nestt:\/\/\/?(ar|room-planner)(?:\/([a-z0-9-]+))?\/?(\?[^#]*)?(?:#.*)?$/i.exec(rawUrl);
    const url = new URL(appLink ? `https://app.invalid${appLink[3] ?? ''}` : rawUrl);
    if (!appLink && url.origin !== new URL(site).origin) return null;
    const path = appLink ? `/${appLink[1]}${appLink[2] ? `/${appLink[2]}` : ''}` : url.pathname.replace(/\/$/, '');
    if (path === '/room-planner') {
      const design = url.searchParams.get('design');
      const shareId = url.searchParams.get('share');
      if ((design && design.length > 65_000) || (shareId && !/^[a-z0-9_-]{1,64}$/i.test(shareId))) return null;
      return { kind: 'room', design: design || undefined, shareId: shareId || undefined };
    }
    const route = /^\/ar(?:\/([a-z0-9-]{1,120}))?$/i.exec(path);
    if (!route) return null;
    const slug = route[1] ?? (appLink ? url.searchParams.get('asset') ?? url.searchParams.get('product') : null);
    return slug && /^[a-z0-9-]{1,120}$/i.test(slug) ? { kind: 'product', slug } : null;
  } catch {
    return null;
  }
}

export function readSharedRoom(value: unknown): RoomLayout | null {
  if (!value || typeof value !== 'object') return null;
  const room = value as Partial<RoomLayout>;
  if (typeof room.width !== 'number' || !Number.isFinite(room.width) || room.width < 1 || room.width > 100 ||
      typeof room.length !== 'number' || !Number.isFinite(room.length) || room.length < 1 || room.length > 100 ||
      !Array.isArray(room.items) || room.items.length > 50) return null;
  const seen = new Set<string>();
  const items = room.items.filter(item => {
    if (!item || typeof item.id !== 'string' || !item.id || item.id.length > 80 || seen.has(item.id) ||
        ![item.x, item.z, item.rotation].every(Number.isFinite) || Math.abs(item.x) > 100 || Math.abs(item.z) > 100 || Math.abs(item.rotation) > 3600 ||
        (typeof item.productVariantId !== 'string' && typeof item.slug !== 'string')) return false;
    seen.add(item.id);
    return true;
  });
  return { width: room.width, length: room.length, items };
}
