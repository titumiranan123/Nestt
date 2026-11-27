import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../database/prisma.service.js';
import { ProductsService } from './products.service.js';

function setup(rows: { id: string; variantId: string; source: 'sales' | 'featured' | 'catalog' }[]) {
  const tx = {
    $queryRaw: vi.fn().mockResolvedValue(rows),
    product: { findMany: vi.fn() },
  };
  const transaction = vi.fn((read: (client: typeof tx) => unknown) => read(tx));
  const db = { $transaction: transaction } as unknown as PrismaService;
  return { products: new ProductsService(db), tx, transaction };
}

describe('homepage popular picks', () => {
  it('hydrates only the chosen variants, preserving sales order and fallback labels', async () => {
    const { products, tx, transaction } = setup([
      { id: 'first', variantId: 'available-alternate', source: 'sales' },
      { id: 'second', variantId: 'regular-variant', source: 'sales' },
      { id: 'third', variantId: 'featured-variant', source: 'featured' },
      { id: 'fourth', variantId: 'catalog-variant', source: 'catalog' },
    ]);
    const card = (id: string, variantId: string) => ({ id, variants: [{ id: variantId }] });
    tx.product.findMany.mockResolvedValue([
      card('fourth', 'catalog-variant'), card('third', 'featured-variant'),
      card('second', 'regular-variant'), card('first', 'available-alternate'),
    ]);

    await expect(products.listRecommended()).resolves.toEqual([
      { ...card('first', 'available-alternate'), source: 'sales' },
      { ...card('second', 'regular-variant'), source: 'sales' },
      { ...card('third', 'featured-variant'), source: 'featured' },
      { ...card('fourth', 'catalog-variant'), source: 'catalog' },
    ]);
    expect(transaction).toHaveBeenCalledWith(expect.any(Function), { isolationLevel: 'RepeatableRead' });
    expect(tx.product.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: { in: ['first', 'second', 'third', 'fourth'] } },
      select: expect.objectContaining({
        variants: expect.objectContaining({
          where: { id: { in: ['available-alternate', 'regular-variant', 'featured-variant', 'catalog-variant'] } },
        }),
      }),
    }));
  });

  it('returns an empty result without fetching cards when the catalog has no eligible picks', async () => {
    const { products, tx } = setup([]);
    await expect(products.listRecommended()).resolves.toEqual([]);
    expect(tx.product.findMany).not.toHaveBeenCalled();
  });
});
