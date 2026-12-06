import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service.js';
import { modelFilename } from '../uploads/model-upload.js';
import type { RoomSceneFilters, SaveRoomScene } from './room-scenes.schemas.js';

const itemOrder = [{ sortOrder: 'asc' }, { id: 'asc' }] as const;
const sceneOrder = [{ sortOrder: 'asc' }, { id: 'asc' }] as const;
const adminInclude = {
  items: { orderBy: [...itemOrder], include: { productVariant: { select: {
    id: true, name: true, slug: true, status: true, deletedAt: true, arAsset: true,
    product: { select: { name: true } },
  } } } },
} satisfies Prisma.RoomSceneInclude;

// Keep the public contract independent of the full admin/product records.
const publicSelect = {
  id: true, slug: true, name: true, description: true, category: true,
  furnishingLevel: true, interiorModelUrl: true, thumbnailUrl: true,
  widthM: true, lengthM: true, heightM: true, sceneConfig: true,
  items: { orderBy: [...itemOrder], select: {
    id: true, productVariantId: true, positionX: true, positionY: true,
    positionZ: true, rotationY: true, sortOrder: true,
  } },
} satisfies Prisma.RoomSceneSelect;

// The storefront AR catalog applies the same product/category conditions.
const availableVariant = {
  status: 'active', deletedAt: null,
  product: { is: { status: 'active', deletedAt: null, category: { isPublished: true, deletedAt: null } } },
  arAsset: { is: { isPublished: true, placement: { in: ['floor', 'wall'] } } },
} satisfies Prisma.ProductVariantWhereInput;

function publicWhere(filters: RoomSceneFilters = {}): Prisma.RoomSceneWhereInput {
  return {
    status: 'PUBLISHED',
    ...(filters.category && { category: filters.category }),
    ...(filters.furnishingLevel && { furnishingLevel: filters.furnishingLevel }),
    items: { every: { productVariant: { is: availableVariant } } },
  };
}

function handleWriteError(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') throw new BadRequestException('Room slug is already in use.');
    if (error.code === 'P2025') throw new NotFoundException('Room not found.');
    if (error.code === 'P2003') throw new BadRequestException('A selected product is unavailable.');
  }
  throw error;
}

@Injectable()
export class RoomScenesService {
  constructor(private readonly db: PrismaService) {}

  list() { return this.db.roomScene.findMany({ include: adminInclude, orderBy: [...sceneOrder] }); }

  publicList(filters: RoomSceneFilters = {}) {
    return this.db.roomScene.findMany({ where: publicWhere(filters), select: publicSelect, orderBy: [...sceneOrder] });
  }

  async publicGet(slug: string) {
    const scene = await this.db.roomScene.findFirst({ where: { ...publicWhere(), slug }, select: publicSelect });
    if (!scene) throw new NotFoundException('Room not found.');
    return scene;
  }

  async get(id: string) {
    const scene = await this.db.roomScene.findUnique({ where: { id }, include: adminInclude });
    if (!scene) throw new NotFoundException('Room not found.');
    return scene;
  }

  private async check(data: SaveRoomScene) {
    if (data.status === 'PUBLISHED') {
      if (data.interiorModelUrl?.startsWith('/media/models/')) {
        const modelMatch = modelFilename.exec(data.interiorModelUrl.slice('/media/models/'.length));
        const model = modelMatch?.[2].toLowerCase() === 'glb' && await this.db.mediaUpload.findFirst({ where: {
          id: modelMatch[1], kind: 'MODEL', completedAt: { not: null }, mimeType: 'model/gltf-binary',
        }, select: { id: true } });
        if (!model) throw new BadRequestException('Upload a valid GLB interior model before publishing.');
      }
      const imageMatch = /^\/media\/([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})$/i.exec(data.thumbnailUrl ?? '');
      if (data.thumbnailUrl?.startsWith('/media/')) {
        const image = imageMatch && await this.db.mediaUpload.findFirst({ where: {
          id: imageMatch[1], kind: 'IMAGE', completedAt: { not: null },
        }, select: { id: true } });
        if (!image) throw new BadRequestException('Upload a valid thumbnail before publishing.');
      }
    }
    const ids = [...new Set(data.items.map((item) => item.productVariantId))];
    if (!ids.length) return;
    const count = await this.db.productVariant.count({ where: { id: { in: ids }, ...(data.status === 'PUBLISHED' ? availableVariant : {}) } });
    if (count !== ids.length) {
      throw new BadRequestException(data.status === 'PUBLISHED'
        ? 'Every furniture item must have an active product and a published 3D model.'
        : 'A selected furniture variant does not exist.');
    }
  }

  async save(data: SaveRoomScene, id?: string) {
    await this.check(data);
    const { items, sceneConfig, ...fields } = data;
    const existing = id ? await this.db.roomScene.findUnique({ where: { id }, select: { status: true, publishedAt: true } }) : null;
    if (id && !existing) throw new NotFoundException('Room not found.');
    const publishedAt = fields.status === 'PUBLISHED'
      ? existing?.status === 'PUBLISHED' && existing.publishedAt ? existing.publishedAt : new Date()
      : null;
    const input = { ...fields, sceneConfig: sceneConfig === null ? Prisma.DbNull : sceneConfig, publishedAt };
    const placements = items.map((item, sortOrder) => ({ ...item, sortOrder }));
    try {
      return id
        ? await this.db.roomScene.update({ where: { id }, data: { ...input, items: { deleteMany: {}, create: placements } }, include: adminInclude })
        : await this.db.roomScene.create({ data: { ...input, items: { create: placements } }, include: adminInclude });
    } catch (error) { handleWriteError(error); }
  }

  async remove(id: string) {
    try { await this.db.roomScene.delete({ where: { id } }); } catch (error) { handleWriteError(error); }
  }
}
