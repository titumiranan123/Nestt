import { z } from 'zod';

const slug = z
  .string()
  .trim()
  .min(2)
  .max(255)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const name = z.string().trim().min(2).max(255);
const sortOrder = z.number().int().min(0).max(2_147_483_647);
const description = z.string().trim().max(10000).nullish();
const mediaUrl = z
  .string()
  .trim()
  .max(500)
  .refine((value) => {
    if (/^\/media\/[0-9a-f-]{36}$/i.test(value)) return true;
    return URL.canParse(value) && /^https?:\/\//i.test(value);
  }, 'Enter an HTTP image URL or upload a file.');
const price = z
  .union([
    z.number(),
    z
      .string()
      .trim()
      .regex(/^\d+(?:\.\d+)?$/)
      .transform(Number),
  ])
  .pipe(z.number().min(0).max(99_999_999.99));
const date = z.iso
  .datetime({ offset: true })
  .transform((value) => new Date(value))
  .nullish();
const booleanFilter = z
  .enum(['true', 'false'])
  .transform((value) => value === 'true')
  .optional();

export const catalogQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
  search: z.string().trim().max(255).optional(),
  isActive: booleanFilter,
  isPublished: booleanFilter,
  isFeatured: booleanFilter,
  isOnSale: booleanFilter,
  deleted: booleanFilter,
  categoryId: z.uuid().optional(),
  includeChildren: booleanFilter,
});

export const createCollectionSchema = z.object({
  title: name,
  slug,
  description,
  thumbnail: mediaUrl.nullish(),
  isActive: z.boolean().optional(),
  sortOrder: sortOrder.optional(),
});
export const updateCollectionSchema = createCollectionSchema.partial();

export const createBundleCategorySchema = z.object({
  name,
  slug,
  description,
  imageUrl: mediaUrl.nullish(),
  sortOrder: sortOrder.optional(),
  isActive: z.boolean().optional(),
});
export const updateBundleCategorySchema = createBundleCategorySchema.partial();
export const reorderBundleCategorySchema = z.object({ targetId: z.uuid(), position: z.enum(['before', 'after']) });

function uniqueBy<T, K>(items: T[], key: (item: T) => K) {
  return new Set(items.map(key)).size === items.length;
}

const bundleItems = z
  .array(
    z.object({
      variationId: z.uuid(),
      quantity: z.number().int().min(1).max(2_147_483_647).default(1),
      sortOrder: sortOrder.default(0),
      overridePrice: price.nullish(),
    }),
  )
  .max(100)
  .refine(
    (items) => uniqueBy(items, (item) => item.variationId),
    'Each variant can only be added once.',
  );

const bundleMedia = z
  .array(
    z.object({
      url: mediaUrl,
      type: z.enum(['IMAGE', 'VIDEO']).default('IMAGE'),
      alt: z.string().trim().max(255).nullish(),
      isPrimary: z.boolean().default(false),
      position: sortOrder.default(0),
    }),
  )
  .max(50)
  .refine(
    (items) => items.filter((item) => item.isPrimary).length <= 1,
    'Only one image can be primary.',
  );

export const bundleItemsSchema = z.object({ items: bundleItems });
export const bundleMediaSchema = z.object({ media: bundleMedia });

export const createBundleSchema = z.object({
  sku: z.string().trim().min(2).max(100),
  name,
  slug,
  description,
  subtitle: z.string().trim().max(500).nullish(),
  bundleCategoryId: z.uuid(),
  originalPrice: price,
  bundlePrice: price,
  saleBundlePrice: price.nullish(),
  saleStartAt: date,
  saleEndAt: date,
  metaTitle: z.string().trim().max(255).nullish(),
  metaDescription: z.string().trim().max(1000).nullish(),
  publishedAt: date,
  isActive: z.boolean().optional(),
  isPublished: z.boolean().optional(),
  isAvailable: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  isOnSale: z.boolean().optional(),
  sortOrder: sortOrder.optional(),
  items: bundleItems.optional(),
  media: bundleMedia.optional(),
});
export const updateBundleSchema = createBundleSchema.partial();

const assignmentOrder = z.object({ sortOrder: sortOrder.default(0) });
export const collectionProductsSchema = z.object({
  products: z
    .array(assignmentOrder.extend({ productId: z.uuid() }))
    .max(100)
    .refine(
      (items) => uniqueBy(items, (item) => item.productId),
      'Each product can only be assigned once.',
    ),
});
export const collectionBundlesSchema = z.object({
  bundles: z
    .array(assignmentOrder.extend({ bundleId: z.uuid() }))
    .max(50)
    .refine(
      (items) => uniqueBy(items, (item) => item.bundleId),
      'Each bundle can only be assigned once.',
    ),
});
export const collectionBundleCategoriesSchema = z.object({
  bundleCategories: z
    .array(assignmentOrder.extend({ bundleCategoryId: z.uuid() }))
    .max(50)
    .refine(
      (items) => uniqueBy(items, (item) => item.bundleCategoryId),
      'Each category can only be assigned once.',
    ),
});

export type CatalogQuery = z.infer<typeof catalogQuerySchema>;
export type CreateCollection = z.infer<typeof createCollectionSchema>;
export type UpdateCollection = z.infer<typeof updateCollectionSchema>;
export type CreateBundleCategory = z.infer<typeof createBundleCategorySchema>;
export type UpdateBundleCategory = z.infer<typeof updateBundleCategorySchema>;
export type CreateBundle = z.infer<typeof createBundleSchema>;
export type UpdateBundle = z.infer<typeof updateBundleSchema>;
export type BundleItems = z.infer<typeof bundleItemsSchema>;
export type BundleMedia = z.infer<typeof bundleMediaSchema>;
export type CollectionProducts = z.infer<typeof collectionProductsSchema>;
export type CollectionBundles = z.infer<typeof collectionBundlesSchema>;
export type CollectionBundleCategories = z.infer<
  typeof collectionBundleCategoriesSchema
>;
