import { z } from 'zod';

const optionalText = (max: number) => z.string().trim().max(max).nullish().transform(value => value || null);
const date = z.iso.datetime({ offset: true }).nullish().transform(value => value ? new Date(value) : null);
const assetUrl = z.string().trim().min(1).max(1000).refine(value => {
  if (value.startsWith('/') && !value.startsWith('//')) return true;
  const url = URL.parse(value);
  return !!url && (url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password;
}, 'Use an absolute HTTP(S) URL or a site-relative path');

export const saveHeroAdSchema = z.object({
  title: optionalText(255), subtitle: optionalText(255), description: optionalText(5000), buttonText: optionalText(100),
  brandId: z.uuid().nullish().transform(value => value ?? null),
  categoryId: z.uuid().nullish().transform(value => value ?? null),
  productIds: z.array(z.uuid()).max(100).default([]),
  assets: z.array(z.object({ type: z.enum(['IMAGE', 'VIDEO']), url: assetUrl, alt: optionalText(255) })).max(20).default([]),
  isActive: z.boolean().default(false), sortOrder: z.number().int().min(0).max(999999).default(0),
  startsAt: date, endsAt: date,
}).superRefine((value, ctx) => {
  if (value.categoryId && value.productIds.length) ctx.addIssue({ code: 'custom', path: ['productIds'], message: 'Choose a category or products, not both' });
  if (new Set(value.productIds).size !== value.productIds.length) ctx.addIssue({ code: 'custom', path: ['productIds'], message: 'Products must be unique' });
  if (value.startsAt && value.endsAt && value.endsAt <= value.startsAt) ctx.addIssue({ code: 'custom', path: ['endsAt'], message: 'End must be after start' });
  if (value.isActive && !value.assets.length) ctx.addIssue({ code: 'custom', path: ['assets'], message: 'An active ad needs an asset' });
});
export type SaveHeroAd = z.output<typeof saveHeroAdSchema>;
