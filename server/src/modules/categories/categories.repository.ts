import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service.js';

@Injectable()
export class CategoriesRepository {
  constructor(private readonly db: PrismaService) {}

  listPublished() {
    return this.db.category.findMany({
      where: { isPublished: true, deletedAt: null },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        parent: { select: { id: true, name: true, slug: true } },
        children: {
          where: { isPublished: true, deletedAt: null },
          orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
          select: { id: true, name: true, slug: true, sortOrder: true, logo: true },
        },
      },
    });
  }

  findPublishedBySlug(slug: string) {
    return this.db.category.findFirst({
      where: { slug, isPublished: true, deletedAt: null },
      include: {
        parent: { select: { id: true, name: true, slug: true } },
        children: {
          where: { isPublished: true, deletedAt: null },
          orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
          select: { id: true, name: true, slug: true, sortOrder: true, logo: true },
        },
      },
    });
  }

  listAll() {
    return this.db.category.findMany({
      where: { deletedAt: null },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        parent: { select: { id: true, name: true, slug: true } },
        _count: { select: { children: true, products: true } },
      },
    });
  }

  findAdminById(id: string) {
    return this.db.category.findUnique({
      where: { id },
      include: {
        parent: { select: { id: true, name: true, slug: true } },
        _count: { select: { children: true, products: true } },
      },
    });
  }

  findById(id: string) {
    return this.db.category.findUnique({ where: { id } });
  }

  create(data: Prisma.CategoryUncheckedCreateInput) {
    return this.db.category.create({ data });
  }

  update(id: string, data: Prisma.CategoryUncheckedUpdateInput) {
    return this.db.category.update({ where: { id }, data });
  }

  reorder(id: string, targetId: string, position: 'before' | 'after') {
    return this.db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(51422876)`;
      const source = await tx.category.findFirst({ where: { id, deletedAt: null }, select: { id: true, parentId: true } });
      const target = await tx.category.findFirst({ where: { id: targetId, deletedAt: null }, select: { id: true, parentId: true } });
      if (!source || !target) throw new NotFoundException('Category not found');
      if (source.parentId !== target.parentId) throw new BadRequestException('Categories can only be reordered within the same parent');
      if (id === targetId) return { success: true };
      const siblings = await tx.category.findMany({ where: { parentId: source.parentId, deletedAt: null }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }], select: { id: true } });
      const sourceIndex = siblings.findIndex((item) => item.id === id);
      const [moved] = siblings.splice(sourceIndex, 1);
      const targetIndex = siblings.findIndex((item) => item.id === targetId);
      siblings.splice(targetIndex + (position === 'after' ? 1 : 0), 0, moved);
      for (const [sortOrder, item] of siblings.entries()) {
        await tx.category.update({ where: { id: item.id }, data: { sortOrder } });
      }
      return { success: true };
    });
  }

  countActiveChildren(id: string) {
    return this.db.category.count({ where: { parentId: id, deletedAt: null } });
  }
}
