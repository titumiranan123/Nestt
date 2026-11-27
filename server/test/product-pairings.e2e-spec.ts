import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../src/database/prisma.service.js';
import { TokenService } from '../src/modules/auth/services/token.service.js';
import { ProductsCrudAdminController } from '../src/modules/products/products-crud-admin.controller.js';
import { ProductsService } from '../src/modules/products/products.service.js';
import { UploadsService } from '../src/modules/uploads/uploads.service.js';

const source = '00000000-0000-4000-8000-000000000001';
const target = '00000000-0000-4000-8000-00000000000a';
const path = `/admin/products/${source}/pairings`;
const products = { listPairings: vi.fn().mockResolvedValue([]), updatePairings: vi.fn().mockResolvedValue([]) };

describe('product pairing administration', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [ProductsCrudAdminController],
      providers: [
        { provide: ProductsService, useValue: products },
        { provide: UploadsService, useValue: {} },
        { provide: TokenService, useValue: { accessUser: (token: string) => ({
          id: source, role: token === 'editor' ? 'ADMIN' : 'SUPPORT', status: 'ACTIVE',
        }) } },
        { provide: PrismaService, useValue: {
          rolePermission: { findMany: ({ where }: { where: { role: string; permission: { key: { in: string[] } } } }) =>
            where.permission.key.in
              .filter((key) => key === 'products:read' || where.role === 'ADMIN')
              .map((key) => ({ permission: { key } })) },
          userPermission: { findMany: () => [] },
        } },
      ],
    }).compile();
    app = module.createNestApplication();
    await app.init();
  });

  afterAll(async () => { await app?.close(); });

  it('requires sign-in and grants read access without write access', async () => {
    await request(app.getHttpServer()).get(path).expect(401);
    await request(app.getHttpServer()).get(path).set('Authorization', 'Bearer reader').expect(200, []);
    await request(app.getHttpServer()).put(path).set('Authorization', 'Bearer reader').send({ pairings: [] }).expect(403);
    expect(products.listPairings).toHaveBeenCalledWith(source);
    expect(products.updatePairings).not.toHaveBeenCalled();
  });

  it('rejects duplicate targets regardless of UUID casing and accepts an ordered replacement', async () => {
    const http = request(app.getHttpServer());
    await http.put(path).set('Authorization', 'Bearer editor')
      .send({ pairings: [{ pairedProductId: target }, { pairedProductId: target.toUpperCase() }] }).expect(400);
    await http.put(path).set('Authorization', 'Bearer editor')
      .send({ pairings: [{ pairedProductId: target.toUpperCase() }] }).expect(200, []);
    expect(products.updatePairings).toHaveBeenLastCalledWith(source, [{ pairedProductId: target, isActive: true }]);
    await http.put(path).set('Authorization', 'Bearer editor').send({ pairings: [] }).expect(200, []);
    expect(products.updatePairings).toHaveBeenLastCalledWith(source, []);
  });
});
