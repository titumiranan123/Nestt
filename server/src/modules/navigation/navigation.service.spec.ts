import { describe, expect, it, vi } from 'vitest';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import type { PrismaService } from '../../database/prisma.service.js';
import { itemCreateSchema, validateTarget } from './navigation.schemas.js';
import { NavigationService } from './navigation.service.js';

function setup() {
  const db = {
    $executeRaw: vi.fn(),
    navigationMenu: { findUnique: vi.fn() },
    navigationItem: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
      delete: vi.fn(),
    },
    category: { findFirst: vi.fn() },
    $transaction: vi.fn(),
  };
  db.$transaction.mockImplementation(async (fn: (tx: typeof db) => unknown) =>
    fn(db),
  );
  return { db, service: new NavigationService(db as unknown as PrismaService) };
}
const menuId = 'menu';
const item = (id: string, parentId: string | null, extra = {}) => ({
  id,
  parentId,
  menuId,
  label: id,
  type: 'PAGE',
  url: '/products',
  categoryId: null,
  sortOrder: 0,
  isVisible: true,
  category: null,
  ...extra,
});

describe('navigation validation', () => {
  it('accepts safe links and rejects script, protocol-relative and external page links', () => {
    expect(
      itemCreateSchema.safeParse({
        label: 'Shop',
        type: 'PAGE',
        url: '/products',
      }).success,
    ).toBe(true);
    for (const url of [
      'javascript:alert(1)',
      '//evil.example',
      '/\\evil.example',
    ])
      expect(
        itemCreateSchema.safeParse({ label: 'X', type: 'CUSTOM_URL', url })
          .success,
      ).toBe(false);
    expect(validateTarget({ type: 'PAGE', url: 'https://example.com' })).toBe(
      false,
    );
    expect(
      validateTarget({ type: 'CATEGORY', categoryId: 'x', url: '/x' }),
    ).toBe(false);
  });
});

describe('NavigationService', () => {
  it('rejects cycles and parents in another menu', async () => {
    const { db, service } = setup();
    db.navigationMenu.findUnique.mockResolvedValue({ id: menuId });
    db.navigationItem.findFirst.mockResolvedValue(item('a', null));
    db.navigationItem.findUnique.mockResolvedValueOnce({
      parentId: 'a',
      menuId,
    });
    await expect(
      service.updateItem(menuId, 'a', { parentId: 'b' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    db.navigationItem.findUnique.mockResolvedValueOnce({
      parentId: null,
      menuId: 'other',
    });
    await expect(
      service.updateItem(menuId, 'a', { parentId: 'b' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
  it('rejects deletion of an item with children', async () => {
    const { db, service } = setup();
    db.navigationItem.findFirst.mockResolvedValue({ id: 'a' });
    db.navigationItem.count.mockResolvedValue(1);
    await expect(service.deleteItem(menuId, 'a')).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(db.navigationItem.delete).not.toHaveBeenCalled();
  });
  it('returns only visible published category branches in the public tree', async () => {
    const { db, service } = setup();
    db.navigationMenu.findUnique.mockResolvedValue({
      id: menuId,
      name: 'Main',
      location: 'HEADER',
      isPublished: true,
      items: [
        item('root', null),
        item('child', 'root'),
        item('hidden', null, { isVisible: false }),
        item('hidden-child', 'hidden'),
        item('unpublished', null, {
          type: 'CATEGORY',
          category: {
            id: 'c',
            name: 'Sofa',
            slug: 'sofa',
            isPublished: false,
            deletedAt: null,
          },
        }),
        item('deleted', null, {
          type: 'CATEGORY',
          category: {
            id: 'd',
            name: 'Chair',
            slug: 'chair',
            isPublished: true,
            deletedAt: new Date(),
          },
        }),
      ],
    });
    const result = await service.publicMenu('HEADER');
    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({
      id: 'root',
      children: [{ id: 'child' }],
    });
    db.navigationMenu.findUnique.mockResolvedValue({ isPublished: false });
    await expect(service.publicMenu('HEADER')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
