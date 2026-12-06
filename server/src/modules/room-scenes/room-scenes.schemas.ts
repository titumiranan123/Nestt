import { z } from 'zod';

const url = z.string().trim().max(1000).refine(value => {
  if (value.startsWith('/') && !value.startsWith('//') && !value.includes('\\')) return true;
  const parsed = URL.parse(value); return !!parsed && ['http:', 'https:'].includes(parsed.protocol) && !parsed.username && !parsed.password;
}, 'Use a site-relative path or HTTP(S) URL');
const number = z.number().finite();
const item = z.object({ productVariantId: z.uuid(), positionX: number.min(-100).max(100), positionY: number.min(-10).max(10).default(0), positionZ: number.min(-100).max(100), rotationY: number.min(-3600).max(3600).default(0) });
export const saveRoomSceneSchema = z.object({
  name: z.string().trim().min(1).max(160), slug: z.string().trim().min(1).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim().max(5000).nullish().transform(v => v || null), category: z.enum(['LIVING_ROOM', 'BEDROOM', 'OFFICE', 'DINING', 'OTHER']), furnishingLevel: z.enum(['EMPTY', 'SEMI_FURNISHED', 'FULLY_FURNISHED']), status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).default('DRAFT'),
  interiorModelUrl: url.nullish().transform(v => v || null), thumbnailUrl: url.nullish().transform(v => v || null), widthM: number.min(1).max(8), lengthM: number.min(1).max(8), heightM: number.min(2).max(4), sortOrder: z.number().int().min(0).max(999999).default(0),
  sceneConfig: z.object({version: z.literal(1), camera: z.object({position: z.tuple([number, number, number]), target: z.tuple([number, number, number])}).optional()}).strict().nullish().transform(v => v ?? null), items: z.array(item).max(50).default([]),
}).superRefine((v, ctx) => {
  if (v.furnishingLevel === 'EMPTY' && v.items.length) ctx.addIssue({code:'custom',path:['items'],message:'Empty rooms cannot contain furniture.'});
  if (v.status === 'PUBLISHED' && (!v.interiorModelUrl || !v.thumbnailUrl)) ctx.addIssue({code:'custom',path:['interiorModelUrl'],message:'Published rooms need an interior model and thumbnail.'});
  if (v.status === 'PUBLISHED' && v.furnishingLevel !== 'EMPTY' && !v.items.length) ctx.addIssue({code:'custom',path:['items'],message:'Furnished rooms need at least one furniture item.'});
});
export type SaveRoomScene = z.output<typeof saveRoomSceneSchema>;

export const roomSceneFiltersSchema = z.object({
  category: z.enum(['LIVING_ROOM', 'BEDROOM', 'OFFICE', 'DINING', 'OTHER']).optional(),
  furnishingLevel: z.enum(['EMPTY', 'SEMI_FURNISHED', 'FULLY_FURNISHED']).optional(),
});
export type RoomSceneFilters = z.output<typeof roomSceneFiltersSchema>;
