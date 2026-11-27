import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../database/prisma.service.js';
import { CatalogGroupsService } from './catalog-groups.service.js';

describe('bundle category ordering', () => {
  it.each([
    ['a', 'c', 'after', ['b', 'c', 'a']],
    ['c', 'a', 'before', ['c', 'a', 'b']],
  ] as const)('moves a category relative to another', async (id, target, position, expected) => {
    const update = vi.fn();
    const tx = { $executeRaw: vi.fn(), bundleCategory: { findMany: vi.fn().mockResolvedValue([{ id: 'a' }, { id: 'b' }, { id: 'c' }]), update } };
    const db = { $transaction: (run: (client: typeof tx) => unknown) => run(tx) } as unknown as PrismaService;
    await new CatalogGroupsService(db).reorderBundleCategory(id, target, position);
    expect(update.mock.calls.map(([input]) => input.where.id)).toEqual(expected);
    expect(update.mock.calls.map(([input]) => input.data.sortOrder)).toEqual([0, 1, 2]);
  });

  it('rejects missing categories without changing the order', async () => {
    const update = vi.fn();
    const tx = { $executeRaw: vi.fn(), bundleCategory: { findMany: vi.fn().mockResolvedValue([{ id: 'a' }]), update } };
    const db = { $transaction: (run: (client: typeof tx) => unknown) => run(tx) } as unknown as PrismaService;
    await expect(new CatalogGroupsService(db).reorderBundleCategory('a', 'missing', 'before')).rejects.toBeInstanceOf(NotFoundException);
    expect(update).not.toHaveBeenCalled();
  });
});
