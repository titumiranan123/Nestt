import { z } from 'zod';
import { modelFilename } from '../../uploads/model-upload.js';

function uploadedModel(extension: 'glb' | 'usdz') {
  const prefix = '/media/models/';
  return z.string().refine((url) => url.startsWith(prefix) &&
    modelFilename.exec(url.slice(prefix.length))?.[2] === extension);
}

export const upsertARProductAssetSchema = z.strictObject({
  modelUrl: z.union([z.url().max(1000), uploadedModel('glb')]),
  usdzUrl: z.union([z.url({ protocol: /^https?$/ }).max(1000), uploadedModel('usdz')]).nullish(),
  dimensionsMm: z.tuple([
    z.number().positive().max(10000),
    z.number().positive().max(10000),
    z.number().positive().max(10000),
  ]),
  dimensionsVerified: z.boolean().optional(),
  placement: z.enum(['floor', 'wall']).default('floor'),
  isPublished: z.boolean().default(false),
});

export type UpsertARProductAsset = z.infer<typeof upsertARProductAssetSchema>;
