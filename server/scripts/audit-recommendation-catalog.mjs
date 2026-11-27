import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const attributeSlugs = ['configuration', 'material', 'finish', 'room'];
const publicCategory = { deletedAt: null, isPublished: true };
const availableStockStatuses = new Set(['IN_STOCK', 'LOW_STOCK']);

async function readCatalog(tx) {
  await tx.$executeRaw`SET TRANSACTION READ ONLY`;
  const [{ dimensionsVerificationAvailable }] = await tx.$queryRaw`
    SELECT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = current_schema() AND table_name = 'ar_product_assets'
        AND column_name = 'dimensionsVerified'
    ) AS "dimensionsVerificationAvailable"
  `;
  const categories = await tx.category.findMany({
    where: publicCategory,
    select: { id: true, slug: true, parentId: true },
  });
  const attributes = await tx.attribute.findMany({
    where: { slug: { in: attributeSlugs }, ...publicCategory },
    select: {
      id: true,
      slug: true,
      options: { where: publicCategory, select: { id: true } },
    },
  });
  const products = await tx.product.findMany({
    where: { status: 'active', deletedAt: null },
    select: {
      id: true,
      categoryId: true,
      useEnvironment: true,
      isPriceOnRequest: true,
      variants: {
        where: { status: 'active', deletedAt: null },
        select: {
          isDefault: true,
          price: true,
          stockQty: true,
          stockStatus: true,
          variantOptions: { select: { attributeId: true, attributeOptionId: true } },
          arAsset: { select: {
            isPublished: true, dimensionsMm: true, placement: true,
            ...(dimensionsVerificationAvailable ? { dimensionsVerified: true } : {}),
          } },
        },
      },
    },
  });
  const pairs = await tx.pairWellWith.findMany({
    where: { isActive: true },
    select: { sourceProductId: true, pairedProductId: true },
  });
  return { attributes, categories, products, pairs, dimensionsVerificationAvailable };
}

function hasDimensions({ arAsset }) {
  const dimensions = arAsset?.dimensionsMm;
  return arAsset?.isPublished && Array.isArray(dimensions) && dimensions.length === 3 &&
    dimensions.every((dimension) => Number.isFinite(dimension) && dimension > 0 && dimension <= 10000);
}

function summarize(products, attributes, sourcesWithSiblingCandidates) {
  const activeVariants = products.flatMap(({ variants }) => variants);
  const eligibleProducts = products.filter(({ eligibleVariants }) => eligibleVariants.length > 0);
  const eligibleVariants = eligibleProducts.flatMap((product) => product.eligibleVariants);
  const stockMismatches = activeVariants.filter((variant) =>
    (availableStockStatuses.has(variant.stockStatus) && variant.stockQty <= 0) ||
    (variant.stockStatus === 'OUT_OF_STOCK' && variant.stockQty > 0));
  const groups = Map.groupBy(eligibleProducts, ({ categoryId, useEnvironment }) => categoryId + ':' + useEnvironment);
  const forAttribute = (slug) => {
    const attribute = attributes.get(slug);
    if (!attribute) return 0;
    return eligibleVariants.filter(({ variantOptions }) => variantOptions.some(({ attributeId, attributeOptionId }) =>
      attributeId === attribute.id && attribute.optionIds.has(attributeOptionId))).length;
  };

  return {
    activeProducts: products.length,
    activeVariants: activeVariants.length,
    productsWithoutActiveVariants: products.filter(({ variants }) => variants.length === 0).length,
    productsWithoutSingleActiveDefault: products.filter(({ variants }) =>
      variants.length > 0 && variants.filter(({ isDefault }) => isDefault).length !== 1).length,
    priceOnRequestProducts: products.filter(({ isPriceOnRequest }) => isPriceOnRequest).length,
    preorderVariants: activeVariants.filter(({ stockStatus }) => stockStatus === 'PREORDER').length,
    variantsWithStockMismatch: stockMismatches.length,
    variantsWithoutPositivePrice: activeVariants.filter(({ price }) => !(Number(price) > 0)).length,
    eligibleProducts: eligibleProducts.length,
    eligibleVariants: eligibleVariants.length,
    eligibleVariantsWithAttributes: Object.fromEntries(attributeSlugs.map((slug) => [slug, forAttribute(slug)])),
    eligibleVariantsWithPublishedDimensions: eligibleVariants.filter(hasDimensions).length,
    eligibleFloorVariantsWithPublishedDimensions: eligibleVariants.filter((variant) =>
      variant.arAsset?.placement === 'floor' && hasDimensions(variant)).length,
    eligibleFloorVariantsWithVerifiedDimensions: eligibleVariants.filter((variant) =>
      variant.arAsset?.placement === 'floor' && variant.arAsset.dimensionsVerified && hasDimensions(variant)).length,
    sourceProductsWithoutExactCategoryCandidates: products.filter(({ id, categoryId, useEnvironment }) =>
      !(groups.get(categoryId + ':' + useEnvironment) ?? []).some((candidate) => id !== candidate.id)).length,
    sourceProductsWithSiblingCandidates: products.filter(({ id }) =>
      sourcesWithSiblingCandidates.has(id)).length,
  };
}

function findSourcesWithSiblingCandidates(categories, productsByCategory, room) {
  if (!room) return new Set();

  function roomKeys(variants, useEnvironment) {
    return variants.flatMap(({ variantOptions }) => variantOptions
      .filter(({ attributeId, attributeOptionId }) =>
        attributeId === room.id && room.optionIds.has(attributeOptionId))
      .map(({ attributeOptionId }) => useEnvironment + ':' + attributeOptionId));
  }

  const sources = new Set();
  const siblingsByParent = Map.groupBy(categories.filter(({ parentId }) =>
    productsByCategory.has(parentId)), ({ parentId }) => parentId);

  for (const siblings of siblingsByParent.values()) {
    const eligibleCategoriesByRoom = new Map();
    for (const { id } of siblings) {
      for (const product of productsByCategory.get(id)) {
        for (const key of roomKeys(product.eligibleVariants, product.useEnvironment)) {
          if (!eligibleCategoriesByRoom.has(key)) eligibleCategoriesByRoom.set(key, new Set());
          eligibleCategoriesByRoom.get(key).add(id);
        }
      }
    }

    for (const { id } of siblings) {
      for (const product of productsByCategory.get(id)) {
        const hasSibling = roomKeys(product.variants, product.useEnvironment).some((key) => {
          const candidateCategories = eligibleCategoriesByRoom.get(key);
          return candidateCategories?.size > 1 || (candidateCategories?.size === 1 && !candidateCategories.has(id));
        });
        if (hasSibling) sources.add(product.id);
      }
    }
  }

  return sources;
}

export function auditCatalog({ attributes, categories, products, pairs, dimensionsVerificationAvailable }) {
  const publishedAttributes = new Map(attributes.map(({ id, slug, options }) =>
    [slug, { id, optionIds: new Set(options.map((option) => option.id)) }]));
  const byCategory = Map.groupBy(products, ({ categoryId }) => categoryId);
  const categoryIds = new Set(categories.map(({ id }) => id));
  const productsByCategory = new Map();

  for (const category of categories) {
    const categoryProducts = (byCategory.get(category.id) ?? []).map((product) => ({
      ...product,
      eligibleVariants: product.isPriceOnRequest ? [] : product.variants.filter((variant) =>
        Number(variant.price) > 0 && variant.stockQty > 0 && availableStockStatuses.has(variant.stockStatus)),
    }));
    productsByCategory.set(category.id, categoryProducts);
  }

  const scopedProducts = [...productsByCategory.values()].flat();
  const siblingSources = findSourcesWithSiblingCandidates(categories, productsByCategory, publishedAttributes.get('room'));
  const eligibleProductIds = new Set(scopedProducts.filter(({ eligibleVariants }) => eligibleVariants.length)
    .map(({ id }) => id));
  const sourceProductIds = new Set(scopedProducts.map(({ id }) => id));

  return {
    dimensionsVerificationAvailable,
    activeProductsOutsidePublishedCategories: products.length - scopedProducts.length,
    publishedAttributes: attributeSlugs.filter((slug) => publishedAttributes.has(slug)),
    ...summarize(scopedProducts, publishedAttributes, siblingSources),
    activePairingsWithEligibleTarget: pairs.filter(({ sourceProductId, pairedProductId }) =>
      sourceProductId !== pairedProductId && sourceProductIds.has(sourceProductId) &&
      eligibleProductIds.has(pairedProductId)).length,
    byCategory: categories.map((category) => ({
      category: category.slug,
      hasPublishedParent: categoryIds.has(category.parentId),
      ...summarize(productsByCategory.get(category.id), publishedAttributes, siblingSources),
    })).sort((a, b) => a.category.localeCompare(b.category)),
  };
}

async function main() {
  const db = new PrismaClient();
  try {
    const snapshot = await db.$transaction(readCatalog, { isolationLevel: 'RepeatableRead', timeout: 30_000 });
    console.log(JSON.stringify(auditCatalog(snapshot), null, 2));
  } catch (error) {
    const code = error?.code ?? error?.errorCode;
    const safeCode = /^P\d{4}$/.test(code) ? ` (${code})` : '';
    console.error(`Catalog audit failed${safeCode}. Check database connectivity, schema and read access.`);
    process.exitCode = 1;
  } finally {
    await db.$disconnect();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main();
}
