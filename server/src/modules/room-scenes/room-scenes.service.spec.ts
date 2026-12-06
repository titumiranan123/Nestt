import { describe, it, expect, vi } from 'vitest';
import { RoomScenesService } from './room-scenes.service.js';
import { saveRoomSceneSchema } from './room-scenes.schemas.js';

const id = 'a3b3b4a5-7b12-44d2-9853-01b454811002';
const input = () => saveRoomSceneSchema.parse({
  name: 'Room', slug: 'room', category: 'LIVING_ROOM', furnishingLevel: 'FULLY_FURNISHED',
  widthM: 5, lengthM: 4, heightM: 2.8, interiorModelUrl: '/assets/room.glb',
  thumbnailUrl: '/assets/room.webp', status: 'PUBLISHED',
  items: [{ productVariantId: id, positionX: 0, positionZ: 0 }],
});

describe('room scene publishing', () => {
  it('refuses variants not available in the published AR catalog', async () => {
    const db = { productVariant: { count: vi.fn().mockResolvedValue(0) }, roomScene: { create: vi.fn() } };
    await expect(new RoomScenesService(db as never).save(input())).rejects.toThrow('published 3D model');
    expect(db.roomScene.create).not.toHaveBeenCalled();
    expect(db.productVariant.count.mock.calls[0][0].where.product.is.category.isPublished).toBe(true);
  });

  it('keeps duplicate furniture instances and their individual placements', async () => {
    const create = vi.fn().mockResolvedValue({ id: 'scene' });
    const db = { productVariant: { count: vi.fn().mockResolvedValue(1) }, roomScene: { create } };
    const data = input();
    data.items.push({ ...data.items[0], positionX: 2 });
    await new RoomScenesService(db as never).save(data);
    expect(create.mock.calls[0][0].data.items.create).toMatchObject([{ sortOrder: 0 }, { sortOrder: 1, positionX: 2 }]);
  });

  it('preserves the publication date when a published room is edited', async () => {
    const publishedAt = new Date('2026-01-01T00:00:00Z');
    const update = vi.fn().mockResolvedValue({});
    const db = { productVariant: { count: vi.fn().mockResolvedValue(1) }, roomScene: { update, findUnique: vi.fn().mockResolvedValue({ status: 'PUBLISHED', publishedAt }) } };
    await new RoomScenesService(db as never).save(input(), id);
    expect(update.mock.calls[0][0].data.publishedAt).toEqual(publishedAt);
  });

  it('filters public rooms and hides scenes with unavailable variants', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const db = { roomScene: { findMany } };
    await new RoomScenesService(db as never).publicList({ category: 'BEDROOM' });
    const query = findMany.mock.calls[0][0];
    expect(query.where).toMatchObject({ status: 'PUBLISHED', category: 'BEDROOM', items: { every: { productVariant: { is: { status: 'active', arAsset: { is: { isPublished: true } } } } } } });
    expect(query.select.items.select.productVariantId).toBe(true);
  });

  it('does not expose draft or unavailable scenes by slug', async () => {
    const findFirst = vi.fn().mockResolvedValue(null);
    const db = { roomScene: { findFirst } };
    await expect(new RoomScenesService(db as never).publicGet('draft')).rejects.toThrow('Room not found');
    expect(findFirst.mock.calls[0][0].where.status).toBe('PUBLISHED');
  });
});
