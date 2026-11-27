import { Prisma } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import {
  bestProducts,
  scoreVariant,
  type RecommendationReference,
  type RecommendationVariant,
} from './product-recommendation-rules.js';

const configuration = { attributeId: 'configuration', attributeOptionId: 'three-seater' };
const material = { attributeId: 'material', attributeOptionId: 'fabric' };
const finish = { attributeId: 'finish', attributeOptionId: 'walnut' };
const reference: RecommendationReference = {
  price: new Prisma.Decimal('100.04'),
  options: { configuration, material, finish },
};

function score(id: string, fields: Partial<RecommendationVariant> = {}, source = reference) {
  return scoreVariant({
    id,
    productId: id,
    isDefault: false,
    sortOrder: 0,
    price: new Prisma.Decimal('100.04'),
    variantOptions: [],
    ...fields,
  }, source, 'SAME_CATEGORY');
}

describe('product recommendation rules', () => {
  it.each([
    ['75.03', 70],
    ['125.05', 70],
    ['75.02', 55],
    ['125.06', 55],
  ])('scores the inclusive 25%% price band using decimal prices (%s)', (price, expected) => {
    const candidate = score('candidate', {
      price: new Prisma.Decimal(price),
      variantOptions: [configuration, material, finish],
    });
    expect(candidate.score).toBe(expected);
    expect(candidate.reasonCodes).toEqual([
      'SAME_CATEGORY', 'SAME_CONFIGURATION', 'SAME_MATERIAL', 'SAME_FINISH',
      ...(expected === 70 ? ['SIMILAR_PRICE'] : []),
    ]);
  });

  it('skips unavailable reference fields and compares the attribute plus option ID', () => {
    const candidate = score('candidate', {
      variantOptions: [{ ...material, attributeId: 'unrelated' }, finish],
    }, { price: null, options: { material } });
    expect(candidate).toMatchObject({ score: 0, priceGap: null, reasonCodes: ['SAME_CATEGORY'] });
  });

  it('deduplicates products and uses price, default variant, sort order and stable IDs for ties', () => {
    const candidates = [
      score('a5', { productId: 'a', isDefault: true, sortOrder: 4 }),
      score('a4', { productId: 'a', isDefault: true, sortOrder: 2 }),
      score('a3', { productId: 'a', isDefault: true, sortOrder: 2 }),
      score('a2', { productId: 'a', isDefault: true, price: new Prisma.Decimal('98.04') }),
      score('a1', { productId: 'a', sortOrder: 0 }),
      score('c', { price: new Prisma.Decimal('95.04') }),
      score('b'),
    ];
    expect(bestProducts(candidates, 2).map(({ variant }) => variant.id)).toEqual(['a3', 'b']);
    expect(bestProducts([...candidates, score('best', {
      productId: 'a', variantOptions: [configuration], price: new Prisma.Decimal('106.04'),
    })], 1).map(({ variant }) => variant.id)).toEqual(['best']);
  });
});
