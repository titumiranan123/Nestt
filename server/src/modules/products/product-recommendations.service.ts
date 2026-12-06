import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AppConfigService } from '../../config/app.config.js';
import { PrismaService } from '../../database/prisma.service.js';
import {
  bestProducts,
  RECOMMENDATION_LIMIT,
  RECOMMENDATION_RULE_VERSION,
  recommendationAttributes,
  scoreVariant,
  type RankedVariant,
  type RecommendationReference,
  type VariantOption,
} from './product-recommendation-rules.js';
import { storefrontProductCardSelect } from './products.service.js';
import { purchasableVariant } from './purchasable-variant.js';

const CANDIDATE_BATCH_SIZE = 100;
const published = { isPublished: true, deletedAt: null };
const active = { status: 'active', deletedAt: null } as const;
const optionSelect = { attributeId: true, attributeOptionId: true } satisfies Prisma.ProductVariantOptionSelect;
const { variants: cardVariants, ...productSummary } = storefrontProductCardSelect;
const cardSelect = {
  id: true,
  name: true,
  slug: true,
  price: true,
  media: cardVariants.select.media,
  arAsset: { select: { isPublished: true } },
  product: { select: productSummary },
} satisfies Prisma.ProductVariantSelect;

@Injectable()
export class ProductRecommendationsService {
  constructor(
    private readonly db: PrismaService,
    private readonly config: AppConfigService,
  ) {}

  list(slug: string, variantId?: string) {
    return this.db.$transaction(async (tx) => {
      const source = await tx.product.findFirst({
        where: { slug, ...active, category: published },
        select: {
          id: true,
          useEnvironment: true,
          isPriceOnRequest: true,
          category: { select: { id: true, parentId: true } },
          variants: {
            where: { ...active, id: variantId },
            orderBy: [{ isDefault: 'desc' }, { sortOrder: 'asc' }, { id: 'asc' }],
            take: 1,
            select: { price: true, variantOptions: { select: optionSelect } },
          },
        },
      });
      if (!source) throw new NotFoundException('Product not found');
      const sourceVariant = source.variants[0];
      if (variantId && !sourceVariant) {
        throw new BadRequestException('variantId must belong to an active variant of this product');
      }

      const reference: RecommendationReference = {
        price: !source.isPriceOnRequest && sourceVariant?.price.gt(0) ? sourceVariant.price : null,
        options: await this.referenceOptions(tx, sourceVariant?.variantOptions ?? []),
      };
      const sameProductType = {
        ...active,
        id: { not: source.id },
        useEnvironment: source.useEnvironment,
        isPriceOnRequest: false,
      } satisfies Prisma.ProductWhereInput;

      const ranked = await this.rankTier(tx, reference, {
        product: { ...sameProductType, category: { ...published, id: source.category.id } },
      }, 'SAME_CATEGORY', RECOMMENDATION_LIMIT);

      const remaining = RECOMMENDATION_LIMIT - ranked.length;
      const room = reference.options.room;
      if (remaining > 0 && this.config.values.RECOMMENDATIONS_SIBLING_FALLBACK_ENABLED &&
        source.category.parentId && room) {
        ranked.push(...await this.rankTier(tx, reference, {
          product: {
            ...sameProductType,
            category: {
              ...published,
              id: { not: source.category.id },
              parentId: source.category.parentId,
              parent: published,
            },
          },
          variantOptions: { some: room },
        }, 'SIBLING_CATEGORY_SAME_ROOM', remaining));
      }

      return {
        ruleVersion: RECOMMENDATION_RULE_VERSION,
        items: await this.cards(tx, ranked),
      };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
  }

  private async referenceOptions(tx: Prisma.TransactionClient, variantOptions: VariantOption[]) {
    const options: RecommendationReference['options'] = {};
    if (!variantOptions.length) return options;

    const publishedOptions = await tx.attributeOption.findMany({
      where: {
        ...published,
        id: { in: variantOptions.map(({ attributeOptionId }) => attributeOptionId) },
        attribute: { ...published, slug: { in: [...recommendationAttributes] } },
      },
      select: { id: true, attributeId: true, attribute: { select: { slug: true } } },
    });
    for (const option of publishedOptions) {
      const slug = recommendationAttributes.find((key) => key === option.attribute.slug);
      if (slug && variantOptions.some(({ attributeId, attributeOptionId }) =>
        attributeId === option.attributeId && attributeOptionId === option.id)) {
        options[slug] = { attributeId: option.attributeId, attributeOptionId: option.id };
      }
    }
    return options;
  }

  private async rankTier(
    tx: Prisma.TransactionClient,
    reference: RecommendationReference,
    scope: Prisma.ProductVariantWhereInput,
    reason: RankedVariant['reasonCodes'][0],
    limit: number,
  ) {
    let cursor: string | undefined;
    let ranked: RankedVariant[] = [];

    for (;;) {
      const batch = await tx.productVariant.findMany({
        where: {
          ...purchasableVariant,
          ...scope,
          id: cursor === undefined ? undefined : { gt: cursor },
        },
        orderBy: { id: 'asc' },
        take: CANDIDATE_BATCH_SIZE,
        select: {
          id: true, productId: true, price: true, isDefault: true, sortOrder: true,
          variantOptions: { select: optionSelect },
        },
      });
      ranked = bestProducts([...ranked, ...batch.map((variant) => scoreVariant(variant, reference, reason))], limit);
      if (batch.length < CANDIDATE_BATCH_SIZE) return ranked;
      cursor = batch[batch.length - 1].id;
    }
  }

  private async cards(tx: Prisma.TransactionClient, ranked: RankedVariant[]) {
    if (!ranked.length) return [];
    const variants = await tx.productVariant.findMany({
      where: { id: { in: ranked.map(({ variant }) => variant.id) } },
      select: cardSelect,
    });
    const byId = new Map(variants.map((variant) => [variant.id, variant]));

    return ranked.flatMap(({ variant, score, reasonCodes }) => {
      const card = byId.get(variant.id);
      if (!card) return [];
      const { id, name, slug, category, avgRating, totalReviews, isNewArrival, isBestSeller } = card.product;
      const image = card.media[0];
      return [{
        productId: id,
        name,
        slug,
        category,
        avgRating: avgRating?.toString() ?? null,
        totalReviews,
        isNewArrival,
        isBestSeller,
        variantId: card.id,
        variantSlug: card.slug,
        variantName: card.name,
        price: card.price.toFixed(2),
        image: image ? { url: image.url, alt: image.alt } : null,
        hasAr: card.arAsset?.isPublished ?? false,
        href: `/products/${encodeURIComponent(card.slug)}`,
        score,
        reasonCodes,
      }];
    });
  }
}
