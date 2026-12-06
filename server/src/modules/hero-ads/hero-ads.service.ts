import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service.js';
import type { SaveHeroAd } from './hero-ads.schemas.js';

const include = {
  brand: { select: { id: true, name: true, slug: true, logo: true } },
  category: { select: { id: true, name: true, slug: true } },
  products: { orderBy: [{ sortOrder: 'asc' }, { productId: 'asc' }], include: { product: { select: { id: true, name: true, slug: true } } } },
  assets: { orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] },
} satisfies Prisma.HeroAdInclude;
const orderBy = [{ sortOrder: 'asc' }, { id: 'asc' }] satisfies Prisma.HeroAdOrderByWithRelationInput[];

function writeError(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2003') throw new BadRequestException('Select existing brand, category and products.');
    if (error.code === 'P2025') throw new NotFoundException('Hero ad not found.');
  }
  throw error;
}

@Injectable()
export class HeroAdsService {
  constructor(private readonly db: PrismaService) {}
  list() { return this.db.heroAd.findMany({ include, orderBy }); }
  listPublic() {
    const now = new Date();
    return this.db.heroAd.findMany({
      where: { isActive: true, AND: [{ OR: [{ startsAt: null }, { startsAt: { lte: now } }] }, { OR: [{ endsAt: null }, { endsAt: { gt: now } }] }] },
      include, orderBy,
    });
  }
  async get(id: string) {
    const ad = await this.db.heroAd.findUnique({ where: { id }, include });
    if (!ad) throw new NotFoundException('Hero ad not found.');
    return ad;
  }
  create(data: SaveHeroAd) {
    const { productIds, assets, ...fields } = data;
    return this.db.heroAd.create({ data: { ...fields, products: { create: productIds.map((productId, sortOrder) => ({ productId, sortOrder })) }, assets: { create: assets.map((asset, sortOrder) => ({ ...asset, sortOrder })) } }, include }).catch(writeError);
  }
  update(id: string, data: SaveHeroAd) {
    const { productIds, assets, ...fields } = data;
    return this.db.heroAd.update({ where: { id }, data: { ...fields, products: { deleteMany: {}, create: productIds.map((productId, sortOrder) => ({ productId, sortOrder })) }, assets: { deleteMany: {}, create: assets.map((asset, sortOrder) => ({ ...asset, sortOrder })) } }, include }).catch(writeError);
  }
  async remove(id: string) { await this.db.heroAd.delete({ where: { id } }).catch(writeError); }
}
