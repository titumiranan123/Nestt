import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service.js';
import {
  validateTarget,
  type ItemCreate,
  type ItemUpdate,
  type MenuCreate,
  type MenuUpdate,
} from './navigation.schemas.js';

const categorySelect = {
  id: true,
  name: true,
  slug: true,
  isPublished: true,
  deletedAt: true,
} as const;
const itemInclude = { category: { select: categorySelect } } as const;
const orderBy = [{ sortOrder: 'asc' }, { id: 'asc' }] as const;
type Db = Prisma.TransactionClient;
type Item = Prisma.NavigationItemGetPayload<{ include: typeof itemInclude }>;

@Injectable()
export class NavigationService {
  constructor(private readonly db: PrismaService) {}

  async list() {
    return this.db.navigationMenu.findMany({
      orderBy: { location: 'asc' },
      include: { _count: { select: { items: true } } },
    });
  }
  async get(id: string) {
    const menu = await this.db.navigationMenu.findUnique({
      where: { id },
      include: { items: { include: itemInclude, orderBy: [...orderBy] } },
    });
    if (!menu) throw new NotFoundException('Navigation menu not found');
    return menu;
  }
  async createMenu(input: MenuCreate) {
    try {
      return await this.db.navigationMenu.create({ data: input });
    } catch (error) {
      this.mapError(error);
    }
  }
  async updateMenu(id: string, input: MenuUpdate) {
    await this.get(id);
    try {
      return await this.db.navigationMenu.update({
        where: { id },
        data: input,
      });
    } catch (error) {
      this.mapError(error);
    }
  }
  async deleteMenu(id: string) {
    await this.get(id);
    await this.db.navigationMenu.delete({ where: { id } });
    return { deleted: true };
  }

  private async locked<T>(fn: (tx: Db) => Promise<T>): Promise<T> {
    return this.db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(51422877)`;
      return fn(tx);
    });
  }
  private async checkItem(
    tx: Db,
    menuId: string,
    input: ItemCreate,
    id?: string,
  ) {
    if (
      !(await tx.navigationMenu.findUnique({
        where: { id: menuId },
        select: { id: true },
      }))
    )
      throw new NotFoundException('Navigation menu not found');
    if (!validateTarget(input))
      throw new BadRequestException(
        'Category items require a category and no URL; page and custom URL items require a URL and no category',
      );
    if (
      input.categoryId &&
      !(await tx.category.findFirst({
        where: { id: input.categoryId, deletedAt: null },
        select: { id: true },
      }))
    )
      throw new BadRequestException('Category not found');
    let cursor = input.parentId ?? null;
    const seen = new Set<string>();
    while (cursor) {
      if (cursor === id || seen.has(cursor))
        throw new BadRequestException('Navigation parent would create a cycle');
      seen.add(cursor);
      const parent: { parentId: string | null; menuId: string } | null =
        await tx.navigationItem.findUnique({
          where: { id: cursor },
          select: { parentId: true, menuId: true },
        });
      if (!parent || parent.menuId !== menuId)
        throw new BadRequestException('Parent must belong to the same menu');
      cursor = parent.parentId;
    }
  }
  async createItem(menuId: string, input: ItemCreate) {
    return this.locked(async (tx) => {
      await this.checkItem(tx, menuId, input);
      return tx.navigationItem.create({
        data: { ...input, menuId },
        include: itemInclude,
      });
    });
  }
  async updateItem(menuId: string, id: string, input: ItemUpdate) {
    return this.locked(async (tx) => {
      const current = await tx.navigationItem.findFirst({
        where: { id, menuId },
      });
      if (!current) throw new NotFoundException('Navigation item not found');
      const next = { ...current, ...input };
      await this.checkItem(tx, menuId, next, id);
      return tx.navigationItem.update({
        where: { id },
        data: input,
        include: itemInclude,
      });
    });
  }
  async deleteItem(menuId: string, id: string) {
    return this.locked(async (tx) => {
      const item = await tx.navigationItem.findFirst({
        where: { id, menuId },
        select: { id: true },
      });
      if (!item) throw new NotFoundException('Navigation item not found');
      if (await tx.navigationItem.count({ where: { parentId: id } }))
        throw new ConflictException('Move or delete child items first');
      await tx.navigationItem.delete({ where: { id } });
      return { deleted: true };
    });
  }
  async reorder(
    menuId: string,
    id: string,
    targetId: string,
    position: 'before' | 'after',
  ) {
    return this.locked(async (tx) => {
      const source = await tx.navigationItem.findFirst({
        where: { id, menuId },
      });
      const target = await tx.navigationItem.findFirst({
        where: { id: targetId, menuId },
      });
      if (!source || !target)
        throw new NotFoundException('Navigation item not found');
      if (source.parentId !== target.parentId)
        throw new BadRequestException('Items must share the same parent');
      if (id === targetId) return { success: true };
      const siblings = await tx.navigationItem.findMany({
        where: { menuId, parentId: source.parentId },
        orderBy: [...orderBy],
        select: { id: true },
      });
      const [moved] = siblings.splice(
        siblings.findIndex((item) => item.id === id),
        1,
      );
      siblings.splice(
        siblings.findIndex((item) => item.id === targetId) +
          (position === 'after' ? 1 : 0),
        0,
        moved,
      );
      for (const [sortOrder, item] of siblings.entries())
        await tx.navigationItem.update({
          where: { id: item.id },
          data: { sortOrder },
        });
      return { success: true };
    });
  }
  async publicMenu(location: string) {
    const menu = await this.db.navigationMenu.findUnique({
      where: { location },
      include: { items: { include: itemInclude, orderBy: [...orderBy] } },
    });
    if (!menu || !menu.isPublished)
      throw new NotFoundException('Navigation menu not found');
    return this.render(menu);
  }
  async preview(id: string) {
    return this.render(await this.get(id));
  }
  private render(menu: {
    id: string;
    name: string;
    location: string;
    items: Item[];
  }) {
    const visible = menu.items.filter(
      (item) =>
        item.isVisible &&
        (item.type !== 'CATEGORY' ||
          (item.category &&
            item.category.isPublished &&
            !item.category.deletedAt)),
    );
    const children = (
      parentId: string | null,
      ancestors: Set<string>,
    ): unknown[] =>
      visible
        .filter((item) => item.parentId === parentId && !ancestors.has(item.id))
        .map((item) => {
          const {
            category,
            menuId: _menuId,
            parentId: _parentId,
            createdAt: _createdAt,
            updatedAt: _updatedAt,
            ...rest
          } = item;
          return {
            ...rest,
            category: category
              ? { id: category.id, name: category.name, slug: category.slug }
              : null,
            children: children(item.id, new Set([...ancestors, item.id])),
          };
        });
    return {
      id: menu.id,
      name: menu.name,
      location: menu.location,
      items: children(null, new Set()),
    };
  }
  private mapError(error: unknown): never {
    if (
      typeof error === 'object' &&
      error &&
      'code' in error &&
      error.code === 'P2002'
    )
      throw new ConflictException('Navigation location already exists');
    throw error;
  }
}
