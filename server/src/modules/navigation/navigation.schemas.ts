import { z } from 'zod';

const safeUrl = z
  .string()
  .trim()
  .min(1)
  .max(2000)
  .refine((value) => {
    if (
      value.startsWith('/') &&
      !value.startsWith('//') &&
      !value.includes('\\')
    )
      return true;
    try {
      const url = new URL(value);
      return (
        ['http:', 'https:'].includes(url.protocol) &&
        !url.username &&
        !url.password
      );
    } catch {
      return false;
    }
  }, 'Use a relative path or an HTTP(S) URL');
const internalUrl = safeUrl.refine(
  (value) => value.startsWith('/') && !value.startsWith('//'),
  'Use an internal path',
);
const nullableUrl = safeUrl.nullable().optional();
const text = (max: number) => z.string().trim().max(max).nullable().optional();
export const menuCreateSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    location: z
      .string()
      .trim()
      .min(1)
      .max(50)
      .regex(/^[A-Z][A-Z0-9_]*$/),
    isPublished: z.boolean().optional(),
  })
  .strict();
export const menuUpdateSchema = menuCreateSchema.partial();
const itemFields = z
  .object({
    parentId: z.string().uuid().nullable().optional(),
    label: z.string().trim().min(1).max(100),
    type: z.enum(['CATEGORY', 'PAGE', 'CUSTOM_URL']),
    categoryId: z.string().uuid().nullable().optional(),
    url: nullableUrl,
    sortOrder: z.number().finite().optional(),
    isVisible: z.boolean().optional(),
    openInNewTab: z.boolean().optional(),
    featureImage: nullableUrl,
    featureTitle: text(160),
    featureDescription: text(5000),
    featureButtonText: text(100),
    featureUrl: nullableUrl,
  })
  .strict();
export const itemCreateSchema = itemFields;
export const itemUpdateSchema = itemFields.partial();
export const reorderSchema = z
  .object({
    targetId: z.string().uuid(),
    position: z.enum(['before', 'after']),
  })
  .strict();
export function validateTarget(item: {
  type: string;
  categoryId?: string | null;
  url?: string | null;
}) {
  if (item.type === 'CATEGORY') return !!item.categoryId && !item.url;
  if (item.categoryId || !item.url) return false;
  return item.type !== 'PAGE' || internalUrl.safeParse(item.url).success;
}
export type MenuCreate = z.infer<typeof menuCreateSchema>;
export type MenuUpdate = z.infer<typeof menuUpdateSchema>;
export type ItemCreate = z.infer<typeof itemCreateSchema>;
export type ItemUpdate = z.infer<typeof itemUpdateSchema>;
