import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { ProductsService } from './products.service.js';

describe('brand ordering', () => {
  function setup() {
    const update = vi.fn().mockResolvedValue({});
    const tx = { $executeRaw: vi.fn(), brand: { findMany: vi.fn().mockResolvedValue([{ id: 'a' }, { id: 'b' }, { id: 'c' }]), update } };
    const db = { $transaction: (callback: (value: typeof tx) => unknown) => callback(tx) };
    return { service: new ProductsService(db as never), update };
  }
  it('persists the new order', async () => {
    const { service, update } = setup();
    await service.reorderAdminBrand('c', 'a', 'before');
    expect(update.mock.calls.map(([input]) => [input.where.id, input.data.sortOrder])).toEqual([['c', 0], ['a', 1], ['b', 2]]);
  });
  it('rejects missing brands', async () => {
    const { service, update } = setup();
    await expect(service.reorderAdminBrand('a', 'missing', 'after')).rejects.toBeInstanceOf(NotFoundException);
    expect(update).not.toHaveBeenCalled();
  });
});
