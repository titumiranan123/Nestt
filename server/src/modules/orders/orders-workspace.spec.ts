import { Prisma } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../database/prisma.service.js';
import {
  createOrderRemarkSchema,
  exportOrdersSchema,
  quoteAdminOrderSchema,
} from './dto/order.schemas.js';
import { OrdersRepository } from './orders.repository.js';

const decimal = (value: number) => new Prisma.Decimal(value);
const orderId = '00000000-0000-4000-8000-000000000001';
const variantId = '00000000-0000-4000-8000-000000000002';
const variant = {
  id: variantId,
  price: decimal(200),
  sku: 'CHAIR-01',
  product: { name: 'Chair' },
  name: 'Oak',
  media: [],
};
const orderInput = quoteAdminOrderSchema.parse({
  items: [{ variantId, quantity: 2 }],
  phone: '01700000000',
  discountAmount: 10,
  couponCode: 'pos10',
});

function makeRepository(tx: object) {
  const db = {
    ...tx,
    $transaction: (callback: (client: object) => unknown) => callback(tx),
  };
  return new OrdersRepository(db as unknown as PrismaService);
}

function pricingTx() {
  return {
    $executeRaw: vi.fn().mockResolvedValue(1),
    productVariant: { findMany: vi.fn().mockResolvedValue([variant]) },
    coupon: {
      findUnique: vi.fn().mockResolvedValue({
        id: 'coupon-1',
        discountType: 'PERCENTAGE',
        discountValue: decimal(10),
        isActive: true,
        usedCount: 0,
        usageLimit: 5,
      }),
      update: vi.fn(),
    },
    order: { create: vi.fn(async ({ data }) => data) },
    $queryRaw: vi
      .fn()
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ id: variantId }])
      .mockResolvedValueOnce([]),
  };
}

describe('admin order workspace', () => {
  it('prioritizes exact sellable SKU and barcode matches and returns only POS catalog fields', async () => {
    const product = { name: 'Chair', category: { name: 'Seating' }, _count: { variants: 2 } };
    const match = { ...variant, product, sku: 'CHAIR_%', barcode: '12345', stockQty: 6 };
    const related = { ...match, id: orderId, name: 'Walnut', sku: 'CHAIR_%-2', barcode: null };
    const findMany = vi.fn().mockResolvedValueOnce([match]).mockResolvedValueOnce([related]);
    const products = await makeRepository({ productVariant: { findMany } }).searchOfflineProducts('CHAIR_%');

    expect(findMany).toHaveBeenNthCalledWith(1, expect.objectContaining({
      take: 12,
      where: {
        status: 'active',
        deletedAt: null,
        product: { is: { status: 'active', deletedAt: null } },
        OR: [
          { sku: { equals: 'CHAIR_%', mode: 'insensitive' } },
          { barcode: { equals: 'CHAIR_%', mode: 'insensitive' } },
        ],
      },
    }));
    expect(findMany).toHaveBeenNthCalledWith(2, expect.objectContaining({
      take: 11,
      where: expect.objectContaining({
        id: { notIn: [variantId] },
        OR: expect.arrayContaining([{ sku: { contains: 'CHAIR\\_\\%', mode: 'insensitive' } }]),
      }),
    }));
    expect(products).toEqual([
      { variantId, name: 'Chair · Oak', sku: 'CHAIR_%', barcode: '12345', stock: 6, unitPrice: 200, category: 'Seating' },
      { variantId: orderId, name: 'Chair · Walnut', sku: 'CHAIR_%-2', barcode: null, stock: 6, unitPrice: 200, category: 'Seating' },
    ]);
  });

  it('quotes POS discounts without redeeming the coupon', async () => {
    const tx = pricingTx();
    const quote = await makeRepository(tx).quoteAdminOrder(orderInput);
    expect(quote.subTotal.toNumber()).toBe(400);
    expect(quote.couponDiscount.toNumber()).toBe(40);
    expect(quote.totalAmount.toNumber()).toBe(350);
    expect(tx.coupon.update).not.toHaveBeenCalled();
  });

  it('records a POS deposit, reserves stock, and redeems the coupon during creation', async () => {
    const tx = pricingTx();
    await makeRepository(tx).createAdmin(
      'NST-POS-1',
      orderId,
      {
        ...orderInput,
        customerName: 'Sample Buyer',
        phone: '01700000000',
        fulfillmentType: 'PICKUP',
        source: 'POS',
        paymentMethod: 'CASH',
        paymentStatus: 'UNPAID',
        paidAmount: 100,
        expectedTotal: 350,
      },
      { key: 'POS-test-request', fingerprint: 'fingerprint' },
    );
    const { data } = tx.order.create.mock.calls[0][0];
    expect(data.paymentStatus).toBe('PENDING');
    expect(data.metadata.posPaidAmount).toBe('100.00');
    expect(data.checkoutKey.create.key).toBe('POS-test-request');
    expect(data.metadata.posRequestFingerprint).toBe('fingerprint');
    expect(data.payment.create.amount.toNumber()).toBe(350);
    expect(data.payment.create.transactions.create.amount.toNumber()).toBe(100);
    expect(tx.coupon.update).toHaveBeenCalledOnce();
  });

  it('records only the outstanding balance when a POS deposit is settled', async () => {
    const tx = {
      $executeRaw: vi.fn().mockResolvedValue(1),
      $queryRaw: vi.fn().mockResolvedValue([]),
      payment: {
        findUnique: vi
          .fn()
          .mockResolvedValue({
            id: 'payment',
            amount: decimal(350),
            currency: 'BDT',
            method: 'CASH',
            status: 'PENDING',
            order: { metadata: { posPaidAmount: '100.00' } },
          }),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      order: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
      transaction: { create: vi.fn() },
    };
    await makeRepository(tx).updatePaymentStatus(orderId, orderId, {
      status: 'PAID',
    });
    const { data } = tx.transaction.create.mock.calls[0][0];
    expect(data.status).toBe('SUCCESS');
    expect(data.amount.toNumber()).toBe(250);
  });

  it('reduces only the quantity released and reprices the remaining items at their saved unit price', async () => {
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([]),
      order: {
        findUnique: vi.fn().mockResolvedValue({
          version: 4,
          status: 'PENDING',
          paymentStatus: 'UNPAID',
          orderSource: 'POS',
          shippingThanaId: null,
          subTotal: decimal(400),
          shippingCharge: decimal(0),
          discountAmount: decimal(0),
          totalAmount: decimal(400),
          items: [
            {
              id: 'item',
              variantId,
              quantity: 2,
              unitPrice: decimal(200),
              stockReserved: true,
            },
          ],
          payment: { id: 'payment', transactions: [] },
        }),
        update: vi.fn(),
      },
      payment: { update: vi.fn() },
      orderItem: { update: vi.fn(), updateMany: vi.fn() },
    };
    await makeRepository(tx).editAdminOrder(orderId, {
      version: 4,
      shippingThanaId: null,
      billing: null,
      shipping: {
        name: 'Buyer',
        phone: '01700000000',
        city: 'Store pickup',
        area: 'Store pickup',
        region: 'Store pickup',
        address: 'Store pickup',
      },
      items: [{ variantId, quantity: 1 }],
    });
    expect(tx.$queryRaw.mock.calls[1][0].values).toEqual([variantId, 1]);
    expect(tx.orderItem.update).toHaveBeenCalledWith({
      where: { id: 'item' },
      data: { quantity: 1, totalPrice: decimal(200), stockReserved: true },
    });
    expect(tx.payment.update).toHaveBeenCalledWith({
      where: { id: 'payment' },
      data: { amount: decimal(200) },
    });
  });

  it('validates date ranges and call information', () => {
    expect(
      exportOrdersSchema.safeParse({
        orderSource: 'POS',
        from: '2026-11-02',
        to: '2026-11-01',
      }).success,
    ).toBe(false);
    expect(
      createOrderRemarkSchema.safeParse({ type: 'CALL', note: 'Called' })
        .success,
    ).toBe(false);
    expect(
      createOrderRemarkSchema.parse({
        type: 'CALL',
        note: 'Called',
        calledAt: '2026-11-20T04:00:00.000Z',
        callStatus: 'ANSWERED',
      }).calledAt,
    ).toBeInstanceOf(Date);
  });

  it.each(['CALL_ATTEMPT', 'CALL_SUCCESS', 'CALL_FAILED'])('validates call details for %s remarks', (type) => {
    const calledAt = '2026-11-26T14:39:00.000Z';
    const input = { type, note: 'Customer call' };

    for (const callStatus of ['ANSWERED', 'NO_ANSWER', 'BUSY', 'SWITCHED_OFF', 'WRONG_NUMBER']) {
      expect(createOrderRemarkSchema.parse({ ...input, callStatus, calledAt })).toMatchObject({
        type,
        callStatus,
        calledAt: new Date(calledAt),
      });
    }

    expect(createOrderRemarkSchema.safeParse({ ...input, calledAt }).success).toBe(false);
    expect(createOrderRemarkSchema.safeParse({ ...input, callStatus: 'BUSY' }).success).toBe(false);
  });

  it.each(['NOTE', 'SMS_SENT', 'CUSTOMER_MESSAGE', 'ADMIN_MESSAGE'])('validates %s remarks without call details', (type) => {
    const input = { type, note: 'Customer communication' };

    expect(createOrderRemarkSchema.parse(input)).toEqual({ ...input, isInternal: true });
    expect(createOrderRemarkSchema.safeParse({ ...input, callStatus: 'BUSY' }).success).toBe(false);
  });

  it('exports only the selected source and neutralizes CSV formulas', async () => {
    const findMany = vi.fn().mockResolvedValue([
      {
        id: orderId,
        orderCode: 'NST-POS-1',
        shippingName: '=1+1',
        shippingPhone: '+8801700000000',
        totalAmount: decimal(350),
        status: 'PENDING',
        paymentStatus: 'PAID',
        createdAt: new Date('2026-11-20T01:00:00Z'),
      },
    ]);
    let csv = '';
    for await (const row of makeRepository({ order: { findMany } }).exportCsv({
      orderSource: 'POS',
      from: '2026-11-20',
      to: '2026-11-20',
    }))
      csv += row;
    expect(csv).toContain(`"'=1+1","'+8801700000000"`);
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          orderSource: 'POS',
          createdAt: {
            gte: new Date('2026-11-19T18:00:00Z'),
            lt: new Date('2026-11-20T18:00:00Z'),
          },
        },
      }),
    );
  });
});
