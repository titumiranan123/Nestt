import { describe, expect, it } from 'vitest';
import { saveLookSectionSchema } from './look-section.schemas.js';
const id = '00000000-0000-4000-8000-000000000001';
const valid = { title: 'Get the look', description: '', isPublished: true, looks: [{ title: 'Living room', imageUrl: '/media/00000000-0000-4000-8000-000000000001', imageAlt: 'Living room', imageWidth: 1200, imageHeight: 800, hotspots: [{ x: 0.3, y: 0.7, productId: id, variantId: null }] }] };
describe('look section validation', () => {
  it('accepts a published image with a product hotspot', () => expect(saveLookSectionSchema.safeParse(valid).success).toBe(true));
  it('rejects missing hotspots on published images', () => expect(saveLookSectionSchema.safeParse({ ...valid, looks: [{ ...valid.looks[0], hotspots: [] }] }).success).toBe(false));
  it('rejects coordinates outside the image and ambiguous targets', () => {
    expect(saveLookSectionSchema.safeParse({ ...valid, looks: [{ ...valid.looks[0], hotspots: [{ x: 1.1, y: 0.5, productId: id, variantId: null }] }] }).success).toBe(false);
    expect(saveLookSectionSchema.safeParse({ ...valid, looks: [{ ...valid.looks[0], hotspots: [{ x: 0.5, y: 0.5, productId: id, variantId: id }] }] }).success).toBe(false);
  });
});
