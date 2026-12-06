import { z } from 'zod';

const placementSchema = z.strictObject({
  id: z.string().trim().min(1).max(80),
  productVariantId: z.uuid().optional(),
  slug: z.string().trim().min(1).max(120).optional(),
  name: z.string().trim().max(255).optional(),
  x: z.number().finite().min(-100).max(100),
  y: z.number().finite().min(-100).max(100),
  z: z.number().finite().min(-100).max(100),
  rotation: z.number().finite().min(-3600).max(3600),
});

export const roomDesignSchema = z.strictObject({
  width: z.number().finite().min(1).max(100),
  length: z.number().finite().min(1).max(100),
  wallColor: z.string().regex(/^#[0-9a-f]{6}$/i).optional(),
  sideWallColor: z.string().regex(/^#[0-9a-f]{6}$/i).optional(),
  height: z.number().finite().min(2).max(4).optional(),
  interiorModelUrl: z.string().max(1000).refine(value => {
    if (value.startsWith('/') && !value.startsWith('//')) return true;
    const url = URL.parse(value);
    return !!url && ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password;
  }).optional(),
  carpetMode: z.enum(['rug', 'full', 'none']).optional(),
  carpetColor: z.string().regex(/^#[0-9a-f]{6}$/i).optional(),
  items: z.array(placementSchema).max(50),
});

export const saveARDesignSchema = z.strictObject({
  title: z.string().trim().min(1).max(120).default('My room design'),
  room: roomDesignSchema,
  shareEnabled: z.boolean().default(false),
});

export const updateARDesignSchema = z.strictObject({
  title: z.string().trim().min(1).max(120).optional(),
  room: roomDesignSchema.optional(),
  shareEnabled: z.boolean().optional(),
}).refine((value) => Object.keys(value).length > 0, 'At least one field is required');

export type SaveARDesign = z.infer<typeof saveARDesignSchema>;
export type UpdateARDesign = z.infer<typeof updateARDesignSchema>;
