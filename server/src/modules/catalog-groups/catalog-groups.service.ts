import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { throwMappedPrismaError } from '../../common/utils/prisma-error.util.js';
import { PrismaService } from '../../database/prisma.service.js';
import { resolveBundlePricing } from './bundle-pricing.js';
import type {
  BundleItems,
  BundleMedia,
  CatalogQuery,
  CollectionBundleCategories,
  CollectionBundles,
  CollectionProducts,
  CreateBundle,
  CreateBundleCategory,
  CreateCollection,
  UpdateBundle,
  UpdateBundleCategory,
  UpdateCollection,
} from './catalog-groups.schemas.js';

const categorySelect = { id: true, name: true, slug: true } as const;
const productSelect = {
  id: true,
  name: true,
  slug: true,
  status: true,
  categoryId: true,
  category: { select: categorySelect },
  variants: {
    where: { deletedAt: null },
    orderBy: [{ isDefault: 'desc' }, { sortOrder: 'asc' }, { id: 'asc' }],
    take: 1,
    select: {
      id: true,
      sku: true,
      name: true,
      price: true,
      media: {
        where: { type: { in: ['product', 'image'] } },
        orderBy: [
          { isPrimary: 'desc' },
          { displayOrder: 'asc' },
          { id: 'asc' },
        ],
        take: 1,
        select: { url: true },
      },
    },
  },
} satisfies Prisma.ProductSelect;

const bundleInclude = {
  bundleCategory: { select: categorySelect },
  media: {
    orderBy: [{ isPrimary: 'desc' }, { position: 'asc' }, { id: 'asc' }],
  },
  _count: { select: { items: true } },
} satisfies Prisma.BundleInclude;

const bundleDetail = {
  ...bundleInclude,
  items: {
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    include: {
      variant: {
        select: {
          id: true,
          name: true,
          sku: true,
          product: { select: { name: true } },
        },
      },
    },
  },
} satisfies Prisma.BundleInclude;

const collectionCounts = {
  _count: { select: { collectionProducts: true } },
} as const;
const ordered = { sortOrder: 'asc' } as const;
type BundleFlag = 'isActive' | 'isPublished' | 'isFeatured' | 'isOnSale';

function contains(search: string) {
  return { contains: search, mode: 'insensitive' } as const;
}

function pagination({ page, limit }: CatalogQuery) {
  return { skip: (page - 1) * limit, take: limit };
}

function pageOf<T>(items: T[], total: number, { page, limit }: CatalogQuery) {
  return {
    items,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

function productOption({
  variants,
  ...product
}: Prisma.ProductGetPayload<{ select: typeof productSelect }>) {
  const variant = variants[0] ?? null;
  const image = variant?.media[0]?.url;
  return {
    ...product,
    image,
    defaultVariant: variant
      ? {
          id: variant.id,
          sku: variant.sku,
          price: variant.price,
          thumbnail: image ? { url: image } : null,
        }
      : null,
  };
}

function bundleItemRows(items: BundleItems['items']) {
  return items.map(({ variationId, ...item }) => ({
    ...item,
    variantId: variationId,
  }));
}

function bundleMediaRows(media: BundleMedia['media']) {
  const hasPrimary = media.some((item) => item.isPrimary);
  return media.map((item, index) => ({
    ...item,
    type: item.type === 'VIDEO' ? ('video' as const) : ('image' as const),
    isPrimary: hasPrimary ? item.isPrimary : index === 0,
  }));
}

function bundlePricing(bundle: {
  originalPrice: Prisma.Decimal | number;
  bundlePrice: Prisma.Decimal | number;
  saleBundlePrice?: Prisma.Decimal | number | null;
  saleStartAt?: Date | null;
  saleEndAt?: Date | null;
  isOnSale?: boolean;
}) {
  const { savings, discountPercent } = resolveBundlePricing({
    ...bundle,
    originalPrice: Number(bundle.originalPrice),
    bundlePrice: Number(bundle.bundlePrice),
    saleBundlePrice:
      bundle.saleBundlePrice == null ? null : Number(bundle.saleBundlePrice),
  });
  return { savings, discountPercent };
}

function validateSaleWindow({
  saleStartAt,
  saleEndAt,
}: Pick<CreateBundle, 'saleStartAt' | 'saleEndAt'>) {
  if (saleStartAt && saleEndAt && saleStartAt > saleEndAt) {
    throw new BadRequestException('Sale end must be after the sale start.');
  }
}

async function write<T>(
  action: Promise<T>,
  resource: string,
  messages: { unique?: string; foreignKey?: string } = {},
) {
  try {
    return await action;
  } catch (error) {
    throwMappedPrismaError(error, {
      notFound: `${resource} or a related record was not found.`,
      unique: messages.unique ?? `${resource} slug already exists.`,
      foreignKey: messages.foreignKey ?? 'A related record could not be found.',
    });
  }
}

@Injectable()
export class CatalogGroupsService {
  constructor(private readonly db: PrismaService) {}

  async listProducts(query: CatalogQuery) {
    const { search, categoryId } = query;
    const where: Prisma.ProductWhereInput = {
      deletedAt: null,
      categoryId: categoryId
        ? { in: await this.categoryIds(categoryId, query.includeChildren) }
        : undefined,
      OR: search
        ? [
            { name: contains(search) },
            { slug: contains(search) },
            { variants: { some: { deletedAt: null, sku: contains(search) } } },
          ]
        : undefined,
    };
    const [products, total] = await this.db.$transaction([
      this.db.product.findMany({
        where,
        ...pagination(query),
        orderBy: [ordered, { name: 'asc' }, { id: 'asc' }],
        select: productSelect,
      }),
      this.db.product.count({ where }),
    ]);
    return pageOf(products.map(productOption), total, query);
  }

  private async categoryIds(categoryId: string, includeChildren?: boolean) {
    if (!includeChildren) return [categoryId];
    const categories = await this.db.category.findMany({
      where: { deletedAt: null },
      select: { id: true, parentId: true },
    });
    const childrenByParent = new Map<string, string[]>();
    for (const { id, parentId } of categories) {
      if (!parentId) continue;
      const children = childrenByParent.get(parentId) ?? [];
      children.push(id);
      childrenByParent.set(parentId, children);
    }
    const ids = new Set([categoryId]);
    for (const parentId of ids) {
      for (const childId of childrenByParent.get(parentId) ?? [])
        ids.add(childId);
    }
    return [...ids];
  }

  async listCollections(query: CatalogQuery) {
    const { search, isActive } = query;
    const where: Prisma.CollectionWhereInput = {
      isActive,
      OR: search
        ? [
            { title: contains(search) },
            { slug: contains(search) },
            { description: contains(search) },
          ]
        : undefined,
    };
    const [items, total] = await this.db.$transaction([
      this.db.collection.findMany({
        where,
        ...pagination(query),
        orderBy: [ordered, { title: 'asc' }, { id: 'asc' }],
        include: collectionCounts,
      }),
      this.db.collection.count({ where }),
    ]);
    return pageOf(items, total, query);
  }

  getCollection(where: Prisma.CollectionWhereUniqueInput) {
    return write(
      this.db.collection.findUniqueOrThrow({
        where,
        include: collectionCounts,
      }),
      'Collection',
    );
  }

  createCollection(input: CreateCollection, createdBy: string) {
    return write(
      this.db.collection.create({ data: { ...input, createdBy } }),
      'Collection',
    );
  }

  updateCollection(id: string, input: UpdateCollection) {
    return write(
      this.db.collection.update({ where: { id }, data: input }),
      'Collection',
    );
  }

  async toggleCollection(id: string) {
    const [updated] = await this.db.$queryRaw<
      { isActive: boolean }[]
    >`UPDATE "collections" SET "isActive" = NOT "isActive", "updatedAt" = CURRENT_TIMESTAMP WHERE id = ${id}::uuid RETURNING "isActive"`;
    if (!updated) throw new NotFoundException('Collection not found.');
    return updated;
  }

  async deleteCollection(id: string) {
    await write(this.db.collection.delete({ where: { id } }), 'Collection');
    return { deleted: true };
  }

  async collectionProducts(id: string) {
    const { collectionProducts } = await write(
      this.db.collection.findUniqueOrThrow({
        where: { id },
        select: {
          collectionProducts: {
            orderBy: [ordered, { productId: 'asc' }],
            include: { product: { select: productSelect } },
          },
        },
      }),
      'Collection',
    );
    return {
      items: collectionProducts.map(({ product, ...item }) => ({
        ...item,
        product: productOption(product),
      })),
    };
  }

  async collectionBundles(id: string) {
    const { collectionBundles } = await write(
      this.db.collection.findUniqueOrThrow({
        where: { id },
        select: {
          collectionBundles: {
            orderBy: [ordered, { bundleId: 'asc' }],
            include: { bundle: { include: bundleInclude } },
          },
        },
      }),
      'Collection',
    );
    return { items: collectionBundles };
  }

  async collectionBundleCategories(id: string) {
    const { collectionBundleCategories } = await write(
      this.db.collection.findUniqueOrThrow({
        where: { id },
        select: {
          collectionBundleCategories: {
            orderBy: [ordered, { bundleCategoryId: 'asc' }],
            include: {
              bundleCategory: {
                include: {
                  _count: {
                    select: { bundles: { where: { deletedAt: null } } },
                  },
                },
              },
            },
          },
        },
      }),
      'Collection',
    );
    return { items: collectionBundleCategories };
  }

  async setCollectionProducts(id: string, { products }: CollectionProducts) {
    await this.updateCollectionContents(id, {
      collectionProducts: {
        deleteMany: {
          productId: { notIn: products.map((item) => item.productId) },
        },
        upsert: products.map((item) => ({
          where: {
            collectionId_productId: {
              collectionId: id,
              productId: item.productId,
            },
          },
          create: item,
          update: { sortOrder: item.sortOrder },
        })),
      },
    });
    return this.collectionProducts(id);
  }

  async setCollectionBundles(id: string, { bundles }: CollectionBundles) {
    await this.updateCollectionContents(id, {
      collectionBundles: {
        deleteMany: {
          bundleId: { notIn: bundles.map((item) => item.bundleId) },
        },
        upsert: bundles.map((item) => ({
          where: {
            collectionId_bundleId: {
              collectionId: id,
              bundleId: item.bundleId,
            },
          },
          create: item,
          update: { sortOrder: item.sortOrder },
        })),
      },
    });
    return this.collectionBundles(id);
  }

  async setCollectionBundleCategories(
    id: string,
    { bundleCategories }: CollectionBundleCategories,
  ) {
    await this.updateCollectionContents(id, {
      collectionBundleCategories: {
        deleteMany: {
          bundleCategoryId: {
            notIn: bundleCategories.map((item) => item.bundleCategoryId),
          },
        },
        upsert: bundleCategories.map((item) => ({
          where: {
            collectionId_bundleCategoryId: {
              collectionId: id,
              bundleCategoryId: item.bundleCategoryId,
            },
          },
          create: item,
          update: { sortOrder: item.sortOrder },
        })),
      },
    });
    return this.collectionBundleCategories(id);
  }

  private updateCollectionContents(
    id: string,
    data: Prisma.CollectionUncheckedUpdateInput,
  ) {
    return write(
      this.db.$transaction(async (tx) => {
        await tx.collection.update({
          where: { id },
          data: { updatedAt: new Date() },
        });
        return tx.collection.update({ where: { id }, data });
      }),
      'Collection',
    );
  }

  async removeCollectionProduct(id: string, productId: string) {
    await write(
      this.db.collectionProduct.delete({
        where: { collectionId_productId: { collectionId: id, productId } },
      }),
      'Collection product',
    );
    return { deleted: true };
  }

  async removeCollectionBundle(id: string, bundleId: string) {
    await write(
      this.db.collectionBundle.delete({
        where: { collectionId_bundleId: { collectionId: id, bundleId } },
      }),
      'Collection bundle',
    );
    return { deleted: true };
  }

  async removeCollectionBundleCategory(id: string, bundleCategoryId: string) {
    await write(
      this.db.collectionBundleCategory.delete({
        where: {
          collectionId_bundleCategoryId: { collectionId: id, bundleCategoryId },
        },
      }),
      'Collection bundle category',
    );
    return { deleted: true };
  }

  async listBundleCategories(query: CatalogQuery) {
    const { search, isActive } = query;
    const where: Prisma.BundleCategoryWhereInput = {
      isActive,
      OR: search
        ? [
            { name: contains(search) },
            { slug: contains(search) },
            { description: contains(search) },
          ]
        : undefined,
    };
    const [items, total] = await this.db.$transaction([
      this.db.bundleCategory.findMany({
        where,
        ...pagination(query),
        orderBy: [ordered, { name: 'asc' }, { id: 'asc' }],
        include: {
          _count: { select: { bundles: { where: { deletedAt: null } } } },
        },
      }),
      this.db.bundleCategory.count({ where }),
    ]);
    return pageOf(items, total, query);
  }

  getBundleCategory(where: Prisma.BundleCategoryWhereUniqueInput) {
    return write(
      this.db.bundleCategory.findUniqueOrThrow({ where }),
      'Bundle category',
    );
  }

  createBundleCategory(input: CreateBundleCategory) {
    return write(
      input.sortOrder !== undefined ? this.db.bundleCategory.create({ data: input }) : this.db.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(51422875)`;
        const { _max } = await tx.bundleCategory.aggregate({ _max: { sortOrder: true } });
        return tx.bundleCategory.create({ data: { ...input, sortOrder: (_max.sortOrder ?? -1) + 1 } });
      }),
      'Bundle category',
    );
  }

  async reorderBundleCategory(id: string, targetId: string, position: 'before' | 'after') {
    return this.db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(51422875)`;
      const categories = await tx.bundleCategory.findMany({ orderBy: [ordered, { name: 'asc' }, { id: 'asc' }], select: { id: true } });
      const source = categories.findIndex((category) => category.id === id);
      if (source < 0 || !categories.some((category) => category.id === targetId)) throw new NotFoundException('Bundle category not found.');
      if (id === targetId) return { success: true };
      const [moved] = categories.splice(source, 1);
      const target = categories.findIndex((category) => category.id === targetId);
      categories.splice(target + (position === 'after' ? 1 : 0), 0, moved);
      for (const [sortOrder, category] of categories.entries()) {
        await tx.bundleCategory.update({ where: { id: category.id }, data: { sortOrder } });
      }
      return { success: true };
    });
  }

  updateBundleCategory(id: string, input: UpdateBundleCategory) {
    return write(
      this.db.bundleCategory.update({ where: { id }, data: input }),
      'Bundle category',
    );
  }

  async toggleBundleCategory(id: string) {
    const [updated] = await this.db.$queryRaw<
      { isActive: boolean }[]
    >`UPDATE "bundle_categories" SET "isActive" = NOT "isActive", "updatedAt" = CURRENT_TIMESTAMP WHERE id = ${id}::uuid RETURNING "isActive"`;
    if (!updated) throw new NotFoundException('Bundle category not found.');
    return updated;
  }

  async deleteBundleCategory(id: string) {
    await this.db.$transaction(async (tx) => {
      const [category] = await tx.$queryRaw<
        { id: string }[]
      >`SELECT id FROM "bundle_categories" WHERE id = ${id}::uuid FOR UPDATE`;
      if (!category) throw new NotFoundException('Bundle category not found.');
      if (await tx.bundle.count({ where: { bundleCategoryId: id } })) {
        throw new ConflictException(
          'Move the bundles to another category before deleting this category.',
        );
      }
      await tx.bundleCategory.delete({ where: { id } });
    });
    return { deleted: true };
  }

  async listBundles(query: CatalogQuery) {
    const {
      search,
      categoryId,
      isActive,
      isPublished,
      isFeatured,
      isOnSale,
      deleted,
    } = query;
    const where: Prisma.BundleWhereInput = {
      bundleCategoryId: categoryId,
      isActive,
      isPublished,
      isFeatured,
      isOnSale,
      deletedAt: deleted ? { not: null } : null,
      OR: search
        ? [
            { name: contains(search) },
            { sku: contains(search) },
            { description: contains(search) },
          ]
        : undefined,
    };
    const [bundles, total] = await this.db.$transaction([
      this.db.bundle.findMany({
        where,
        ...pagination(query),
        orderBy: [ordered, { createdAt: 'desc' }, { id: 'asc' }],
        include: bundleInclude,
      }),
      this.db.bundle.count({ where }),
    ]);
    return pageOf(
      bundles.map((bundle) => ({ ...bundle, ...bundlePricing(bundle) })),
      total,
      query,
    );
  }

  async getBundle(where: Prisma.BundleWhereUniqueInput) {
    const bundle = await write(
      this.db.bundle.findUniqueOrThrow({ where, include: bundleDetail }),
      'Bundle',
    );
    return { ...bundle, ...bundlePricing(bundle) };
  }

  createBundle({ items, media, ...input }: CreateBundle) {
    validateSaleWindow(input);
    const data: Prisma.BundleUncheckedCreateInput = {
      ...input,
      ...bundlePricing(input),
      publishedAt: input.isPublished
        ? (input.publishedAt ?? new Date())
        : input.publishedAt,
      items: items ? { create: bundleItemRows(items) } : undefined,
      media: media ? { create: bundleMediaRows(media) } : undefined,
    };
    return write(
      this.db.bundle.create({ data, include: bundleDetail }),
      'Bundle',
      {
        unique: 'Bundle SKU or slug already exists.',
        foreignKey:
          'The bundle category or a selected variant could not be found.',
      },
    );
  }

  updateBundle(id: string, { items, media, ...input }: UpdateBundle) {
    return this.changeBundle(id, (current) => {
      const pricing = { ...current, ...input };
      if (input.saleStartAt !== undefined || input.saleEndAt !== undefined)
        validateSaleWindow(pricing);
      return {
        ...input,
        ...bundlePricing(pricing),
        publishedAt:
          input.isPublished && !current.isPublished
            ? (input.publishedAt ?? new Date())
            : input.publishedAt,
        items: items
          ? { deleteMany: {}, create: bundleItemRows(items) }
          : undefined,
        media: media
          ? { deleteMany: {}, create: bundleMediaRows(media) }
          : undefined,
      };
    });
  }

  toggleBundle(id: string, flag: BundleFlag) {
    return this.changeBundle(id, (current) => ({
      [flag]: !current[flag],
      publishedAt:
        flag === 'isPublished' && !current.isPublished ? new Date() : undefined,
      ...bundlePricing({ ...current, [flag]: !current[flag] }),
    }));
  }

  setBundleItems(id: string, { items }: BundleItems) {
    return this.updateBundle(id, { items });
  }

  setBundleMedia(id: string, { media }: BundleMedia) {
    return this.updateBundle(id, { media });
  }

  removeBundleItem(id: string, variantId: string) {
    return this.changeBundle(id, () => ({
      items: { delete: { bundleId_variantId: { bundleId: id, variantId } } },
    }));
  }

  removeBundleMedia(id: string, mediaId: string) {
    return this.changeBundle(id, () => ({
      media: { delete: { id: mediaId, bundleId: id } },
    }));
  }

  private changeBundle(
    id: string,
    data: (
      current: Prisma.BundleGetPayload<object>,
    ) => Prisma.BundleUncheckedUpdateInput,
  ) {
    return write(
      this.db.$transaction(async (tx) => {
        const current = await tx.bundle.update({
          where: { id, deletedAt: null },
          data: { updatedAt: new Date() },
        });
        return tx.bundle.update({
          where: { id },
          data: data(current),
          include: bundleDetail,
        });
      }),
      'Bundle',
      {
        unique: 'Bundle SKU or slug already exists.',
        foreignKey:
          'The bundle category or a selected variant could not be found.',
      },
    );
  }

  async trashBundle(id: string) {
    await write(
      this.db.bundle.update({
        where: { id, deletedAt: null },
        data: { deletedAt: new Date(), isActive: false, isPublished: false },
      }),
      'Bundle',
    );
    return { deleted: true };
  }

  restoreBundle(id: string) {
    return write(
      this.db.bundle.update({
        where: { id, deletedAt: { not: null } },
        data: { deletedAt: null, isActive: false, isPublished: false },
      }),
      'Bundle',
    );
  }

  async deleteBundle(id: string) {
    await write(
      this.db.$transaction(async (tx) => {
        await tx.bundle.update({
          where: { id, deletedAt: { not: null } },
          data: { updatedAt: new Date() },
        });
        if (await tx.bundleItem.count({ where: { bundleId: id } })) {
          throw new ConflictException(
            'Restore the bundle and remove its items before permanently deleting it.',
          );
        }
        await tx.bundle.delete({ where: { id } });
      }),
      'Trashed bundle',
    );
    return { deleted: true };
  }
}
