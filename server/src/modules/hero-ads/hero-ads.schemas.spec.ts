import { describe, expect, it } from 'vitest';
import { saveHeroAdSchema } from './hero-ads.schemas.js';

const categoryId = 'a3b3b4a5-7b12-44d2-9853-01b454811001';
const productId = 'a3b3b4a5-7b12-44d2-9853-01b454811002';
const image = { type: 'IMAGE', url: '/assets/figma-home/hero-banner.png' };
describe('hero ad input', () => {
  it('accepts optional content with image or video assets', () => {
    expect(saveHeroAdSchema.safeParse({ isActive: true, assets: [image, { type: 'VIDEO', url: 'https://example.com/video.mp4' }] }).success).toBe(true);
  });
  it('rejects a category combined with products and duplicate products', () => {
    expect(saveHeroAdSchema.safeParse({ categoryId, productIds: [productId] }).success).toBe(false);
    expect(saveHeroAdSchema.safeParse({ productIds: [productId, productId] }).success).toBe(false);
  });
  it('rejects active ads without assets and invalid schedules', () => {
    expect(saveHeroAdSchema.safeParse({ isActive: true }).success).toBe(false);
    expect(saveHeroAdSchema.safeParse({ startsAt: '2026-12-02T00:00:00Z', endsAt: '2026-12-01T00:00:00Z' }).success).toBe(false);
  });
});
