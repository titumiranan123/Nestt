import { z } from 'zod';

export const productPairingsSchema = z.strictObject({
  pairings: z.array(z.strictObject({
    pairedProductId: z.uuid().transform((id) => id.toLowerCase()),
    isActive: z.boolean().default(true),
  })).max(50).refine(
    (pairings) => new Set(pairings.map(({ pairedProductId }) => pairedProductId)).size === pairings.length,
    'Each paired product can appear only once',
  ),
});

export type ProductPairingsInput = z.infer<typeof productPairingsSchema>;
