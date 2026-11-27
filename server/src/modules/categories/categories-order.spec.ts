import { BadRequestException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { CategoriesRepository } from './categories.repository.js';

function setup(source: { id: string; parentId: string | null } | null, target: { id: string; parentId: string | null } | null) {
  const update = vi.fn().mockResolvedValue({});
  const tx = { $executeRaw: vi.fn(), category: { findFirst: vi.fn().mockResolvedValueOnce(source).mockResolvedValueOnce(target), findMany: vi.fn().mockResolvedValue([{ id: 'a' }, { id: 'b' }, { id: 'c' }]), update } };
  const db = { $transaction: (callback: (value: typeof tx) => unknown) => callback(tx) };
  return { repository: new CategoriesRepository(db as never), update };
}

describe('category ordering', () => {
  it('moves a sibling and persists its complete sibling order', async () => {
    const { repository, update } = setup({ id: 'c', parentId: 'parent' }, { id: 'a', parentId: 'parent' });
    await repository.reorder('c', 'a', 'before');
    expect(update.mock.calls.map(([input]) => [input.where.id, input.data.sortOrder])).toEqual([['c', 0], ['a', 1], ['b', 2]]);
  });
  it('rejects moves between different parents', async () => {
    const { repository, update } = setup({ id: 'a', parentId: null }, { id: 'b', parentId: 'parent' });
    await expect(repository.reorder('a', 'b', 'after')).rejects.toBeInstanceOf(BadRequestException);
    expect(update).not.toHaveBeenCalled();
  });
  it('rejects a missing category', async () => {
    const { repository } = setup(null, { id: 'b', parentId: null });
    await expect(repository.reorder('a', 'b', 'before')).rejects.toBeInstanceOf(NotFoundException);
  });
});
