import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppConfigService } from '../src/config/app.config.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { ProductRecommendationsService } from '../src/modules/products/product-recommendations.service.js';
import { ProductsPublicController } from '../src/modules/products/products-public.controller.js';
import { ProductsService } from '../src/modules/products/products.service.js';

const url = '/products/source/recommendations';
const variantId = '00000000-0000-4000-8000-000000000001';
const room = { attributeId: 'rooms', attributeOptionId: 'living-room' };
const config = { RECOMMENDATIONS_SIBLING_FALLBACK_ENABLED: false };
const category = { id: 'sofas', parentId: 'seating' };
const source = {
  id: 'source-product',
  useEnvironment: 'indoor',
  isPriceOnRequest: false,
  category,
  variants: [{ price: new Prisma.Decimal(100), variantOptions: [room] }],
};
const tx = {
  product: { findFirst: vi.fn() },
  productVariant: { findMany: vi.fn() },
  attributeOption: { findMany: vi.fn() },
};

function candidate(id: string, productId: string, price: number) {
  return {
    id, productId, price: new Prisma.Decimal(price), isDefault: false, sortOrder: 0,
    variantOptions: [],
  };
}

function card(variant: ReturnType<typeof candidate>) {
  return {
    ...variant,
    name: 'Walnut',
    media: [{ url: '/walnut.webp', alt: 'Walnut variant' }],
    arAsset: { isPublished: true },
    product: {
      id: variant.productId, name: variant.productId, slug: variant.productId,
      category, avgRating: null, totalReviews: 0,
      isNewArrival: true, isBestSeller: false,
    },
  };
}

describe('GET /products/:slug/recommendations', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [ProductsPublicController],
      providers: [
        ProductRecommendationsService,
        { provide: ProductsService, useValue: {} },
        { provide: AppConfigService, useValue: { values: config } },
        { provide: PrismaService, useValue: { $transaction: (read: (client: typeof tx) => unknown) => read(tx) } },
      ],
    }).compile();
    app = module.createNestApplication();
    await app.init();
  });

  beforeEach(() => {
    vi.resetAllMocks();
    config.RECOMMENDATIONS_SIBLING_FALLBACK_ENABLED = false;
    tx.product.findFirst.mockResolvedValue(source);
    tx.attributeOption.findMany.mockResolvedValue([{ id: room.attributeOptionId, attributeId: room.attributeId, attribute: { slug: 'room' } }]);
  });

  afterAll(async () => { await app?.close(); });

  it('validates the variant query, including duplicate and foreign IDs', async () => {
    await request(app.getHttpServer()).get(url + '?variantId=invalid').expect(400);
    await request(app.getHttpServer()).get(url + `?variantId=${variantId}&variantId=${variantId}`).expect(400);
    expect(tx.product.findFirst).not.toHaveBeenCalled();

    tx.product.findFirst.mockResolvedValueOnce({ ...source, variants: [] });
    await request(app.getHttpServer()).get(url).query({ variantId }).expect(400);
    expect(tx.product.findFirst).toHaveBeenCalledWith(expect.objectContaining({
      select: expect.objectContaining({ variants: expect.objectContaining({
        where: { deletedAt: null, status: 'active', id: variantId },
      }) }),
    }));
  });

  it('returns 404 for a missing source and an empty versioned result when candidates run out', async () => {
    tx.product.findFirst.mockResolvedValueOnce(null);
    await request(app.getHttpServer()).get(url).expect(404);
    tx.productVariant.findMany.mockResolvedValueOnce([]);
    await request(app.getHttpServer()).get(url)
      .expect('Cache-Control', 'no-store')
      .expect(200, { ruleVersion: 'similar-products-v1', items: [] });
    expect(tx.productVariant.findMany).toHaveBeenCalledTimes(1);
  });

  it('includes the best variant across candidate batches and loads only winning cards', async () => {
    const batch = Array.from({ length: 100 }, (_, index) =>
      candidate(`first-${index}`, `product-${index}`, 200));
    const best = candidate('winner', batch[99].productId, 100);
    tx.productVariant.findMany.mockResolvedValueOnce(batch)
      .mockResolvedValueOnce([best])
      .mockResolvedValueOnce([card(batch[10]), card(batch[1]), card(batch[0]), card(best)]);

    const { body } = await request(app.getHttpServer()).get(url).expect(200);
    expect(body.items.map((item: { productId: string }) => item.productId))
      .toEqual(['product-99', 'product-0', 'product-1', 'product-10']);
    expect(body.items[0]).toMatchObject({
      variantId: 'winner', variantName: 'Walnut', price: '100.00', hasAr: true,
      isNewArrival: true, isBestSeller: false,
      image: { url: '/walnut.webp', alt: 'Walnut variant' },
      href: '/products/product-99?variant=winner', score: 15, reasonCodes: ['SAME_CATEGORY', 'SIMILAR_PRICE'],
    });
    expect(tx.productVariant.findMany).toHaveBeenNthCalledWith(2, expect.objectContaining({
      where: expect.objectContaining({ id: { gt: batch[99].id } }),
      take: 100,
    }));
  });

  it('appends a shared-room sibling below exact matches when enabled', async () => {
    config.RECOMMENDATIONS_SIBLING_FALLBACK_ENABLED = true;
    const exact = candidate('exact-variant', 'exact', 200);
    const sibling = candidate('sibling-variant', 'sibling', 100);
    tx.productVariant.findMany.mockResolvedValueOnce([exact])
      .mockResolvedValueOnce([sibling])
      .mockResolvedValueOnce([card(sibling), card(exact)]);
    const { body } = await request(app.getHttpServer()).get(url).expect(200);
    expect(body.items.map((item: { reasonCodes: string[] }) => item.reasonCodes))
      .toEqual([['SAME_CATEGORY'], ['SIBLING_CATEGORY_SAME_ROOM', 'SIMILAR_PRICE']]);
    expect(tx.productVariant.findMany).toHaveBeenNthCalledWith(2, expect.objectContaining({
      where: expect.objectContaining({
        stockQty: { gt: 0 },
        stockStatus: { in: ['IN_STOCK', 'LOW_STOCK'] },
        variantOptions: { some: room },
        product: expect.objectContaining({
          id: { not: source.id }, useEnvironment: 'indoor', isPriceOnRequest: false,
          category: {
            id: { not: 'sofas' }, parentId: 'seating', isPublished: true, deletedAt: null,
            parent: { isPublished: true, deletedAt: null },
          },
        }),
      }),
    }));
  });
});
