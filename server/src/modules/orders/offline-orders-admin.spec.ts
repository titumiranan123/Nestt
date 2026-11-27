import 'reflect-metadata';
import type { ExecutionContext, INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { JwtAuthGuard, type AuthRequest } from '../../common/guards/jwt-auth.guard.js';
import { PrismaService } from '../../database/prisma.service.js';
import { OrdersAdminController } from './orders-admin.controller.js';
import { OrdersService } from './orders.service.js';

describe('admin offline order endpoints', () => {
  const staffId = '00000000-0000-4000-8000-000000000001';
  const readerId = '00000000-0000-4000-8000-000000000002';
  const variantId = '00000000-0000-4000-8000-000000000003';
  const order = {
    customerName: 'Walk-in buyer',
    phone: '01700000001',
    emergencyContactPhone: '01800000001',
    fulfillmentType: 'PICKUP',
    items: [{ variantId, quantity: 2 }],
  };
  const list = { items: [], page: 2, pageSize: 10, total: 0 };
  const orders = {
    listAll: vi.fn(() => list),
    exportCsv: vi.fn(() => ['Order,Source\n', 'POS-101,POS\n']),
    createAdmin: vi.fn(() => ({ id: staffId, orderSource: 'POS' })),
    quoteAdmin: vi.fn(() => ({ totalAmount: '400' })),
    searchOfflineProducts: vi.fn(() => [{ variantId }]),
    listDeliveryAreas: vi.fn(() => []),
    getById: vi.fn(() => ({ id: staffId })),
  };
  const root = '/admin/orders/offline';
  let app: INestApplication;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [OrdersAdminController],
      providers: [
        { provide: OrdersService, useValue: orders },
        { provide: PrismaService, useValue: {
          rolePermission: { findMany: () => [] },
          userPermission: { findMany: ({ where }: { where: { userId: string } }) => {
            const keys = where.userId === readerId
              ? ['orders:read']
              : ['orders:read', 'orders:create', 'orders:export'];
            return keys.map((key) => ({ permission: { key } }));
          } },
        } },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: (context: ExecutionContext) => {
        const req = context.switchToHttp().getRequest<AuthRequest>();
        req.authUserId = req.header('x-test-user') ?? staffId;
        req.authUserRole = 'MANAGER';
        return true;
      } })
      .compile();
    app = module.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('lists and exports only POS orders even when another source is requested', async () => {
    const http = request(app.getHttpServer());
    await http.get(root).query({ page: 2, pageSize: 10, orderSource: 'ONLINE' }).expect(200, list);
    expect(orders.listAll).toHaveBeenCalledWith({ page: 2, pageSize: 10, orderSource: 'POS' });

    await http.get(root + '/export').query({ orderSource: 'PHONE', from: '2026-11-01' })
      .expect('Content-Disposition', 'attachment; filename="nestt-offline-orders.csv"')
      .expect(200, 'Order,Source\nPOS-101,POS\n');
    expect(orders.exportCsv).toHaveBeenCalledWith({ from: '2026-11-01', orderSource: 'POS' });
    await http.get('/admin/orders/' + staffId).expect(200, { id: staffId });
  });

  it('validates POS order submission and assigns the source on the server', async () => {
    const http = request(app.getHttpServer());
    await http.post(root).send({ ...order, source: 'PHONE' }).expect(400);
    await http.post(root).send({ ...order, emergencyContactPhone: order.phone }).expect(400);
    expect(orders.createAdmin).not.toHaveBeenCalled();
    await http.post(root).send(order).expect(201, { id: staffId, orderSource: 'POS' });
    expect(orders.createAdmin).toHaveBeenCalledExactlyOnceWith(staffId, expect.objectContaining({ ...order, source: 'POS' }));
  });

  it('provides validated quote, product search and delivery areas for POS creation', async () => {
    const http = request(app.getHttpServer());
    await http.post(root + '/quote').send({ items: order.items, couponCode: 'SAVE10' }).expect(200, { totalAmount: '400' });
    expect(orders.quoteAdmin).toHaveBeenCalledWith({ items: order.items, discountAmount: 0, couponCode: 'SAVE10' });
    await http.get(root + '/products').query({ search: 'x' }).expect(400);
    await http.get(root + '/products').query({ search: '  CHAIR-01  ' }).expect(200, [{ variantId }]);
    expect(orders.searchOfflineProducts).toHaveBeenCalledExactlyOnceWith('CHAIR-01');
    await http.get(root + '/delivery-areas').expect(200, []);
  });

  it('blocks creation, lookup and export for read-only staff', async () => {
    const http = request(app.getHttpServer());
    await http.get(root).set('x-test-user', readerId).expect(200);
    await http.post(root).set('x-test-user', readerId).send(order).expect(403);
    await http.post(root + '/quote').set('x-test-user', readerId).send({ items: order.items }).expect(403);
    await http.get(root + '/products').set('x-test-user', readerId).query({ search: 'chair' }).expect(403);
    await http.get(root + '/delivery-areas').set('x-test-user', readerId).expect(403);
    await http.get(root + '/export').set('x-test-user', readerId).expect(403);
  });
});
