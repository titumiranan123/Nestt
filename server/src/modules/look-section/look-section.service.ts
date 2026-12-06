import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import type { SaveLookSection } from './look-section.schemas.js';

@Injectable()
export class LookSectionService {
  constructor(private readonly db: PrismaService) {}
  options() { return this.db.product.findMany({ where: { deletedAt: null }, orderBy: { name: 'asc' }, select: { id: true, name: true, variants: { where: { deletedAt: null }, select: { id: true, name: true }, orderBy: { sortOrder: 'asc' } } } }); }
  async get() {
    const section = await this.db.lookSection.findUnique({ where: { id: 1 } });
    if (!section) return null;
    const looks = await this.db.look.findMany({ orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }], include: { hotspots: { orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] } } });
    return { ...section, looks };
  }
  async save(data: SaveLookSection, create: boolean) {
    const products = [...new Set(data.looks.flatMap(l => l.hotspots.flatMap(h => h.productId ? [h.productId] : [])))];
    const variants = [...new Set(data.looks.flatMap(l => l.hotspots.flatMap(h => h.variantId ? [h.variantId] : [])))];
    const [productCount, variantCount] = await Promise.all([this.db.product.count({ where: { id: { in: products }, deletedAt: null } }), this.db.productVariant.count({ where: { id: { in: variants }, deletedAt: null, product: { deletedAt: null } } })]);
    if (productCount !== products.length || variantCount !== variants.length) throw new BadRequestException('One or more selected products no longer exist.');
    try {
      await this.db.$transaction(async tx => {
        if (create) await tx.lookSection.create({ data: { id: 1, title: data.title, description: data.description || null, isPublished: data.isPublished } });
        else await tx.lookSection.update({ where: { id: 1 }, data: { title: data.title, description: data.description || null, isPublished: data.isPublished } });
        await tx.look.deleteMany();
        for (const [sortOrder, look] of data.looks.entries()) {
          await tx.look.create({ data: { title: look.title, imageUrl: look.imageUrl, imageAlt: look.imageAlt, imageWidth: look.imageWidth, imageHeight: look.imageHeight, status: 'PUBLISHED', sortOrder, hotspots: { create: look.hotspots.map((point, order) => ({ ...point, sortOrder: order })) } } });
        }
      });
    } catch (error: any) {
      if (error?.code === 'P2002') throw new ConflictException('The section already exists. Refresh and edit it.');
      if (error?.code === 'P2025') throw new NotFoundException('Section not found. Refresh and create it.');
      throw error;
    }
    return this.get();
  }
  async publicData() {
    const section = await this.db.lookSection.findUnique({ where: { id: 1 } });
    if (!section?.isPublished) return { title: "", description: null, looks: [] };
    const looks = await this.db.look.findMany({ where: { status: 'PUBLISHED' }, orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }], include: { hotspots: { orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }], include: { product: { include: { variants: { where: { status: 'active', deletedAt: null }, orderBy: [{ isDefault: 'desc' }, { sortOrder: 'asc' }], include: { media: { orderBy: [{ isPrimary: 'desc' }, { displayOrder: 'asc' }] } } } } }, variant: { include: { product: true, media: { orderBy: [{ isPrimary: 'desc' }, { displayOrder: 'asc' }] } } } } } } });
    return { title: section.title, description: section.description, looks: looks.map(l => ({ id: l.id, title: l.title, imageUrl: l.imageUrl, imageAlt: l.imageAlt, imageWidth: l.imageWidth, imageHeight: l.imageHeight, hotspots: l.hotspots.flatMap(h => { const product = h.product ?? h.variant?.product; const variant = h.variant ?? h.product?.variants[0]; if (!product || product.deletedAt || product.status !== 'active' || !variant || variant.deletedAt || variant.status !== 'active') return []; return [{ id: h.id, x: Number(h.x), y: Number(h.y), name: product.name, variant: variant.name, price: Number(variant.price), isPriceOnRequest: product.isPriceOnRequest, slug: variant.slug, image: variant.media[0]?.url ?? null }]; }) })) };
  }
}
