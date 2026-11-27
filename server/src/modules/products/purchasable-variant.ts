import type { Prisma, StockStatus } from '@prisma/client';

export const purchasableStockStatuses: StockStatus[] = ['IN_STOCK', 'LOW_STOCK'];
export const purchasableVariant = {
  status: 'active',
  deletedAt: null,
  price: { gt: 0 },
  stockQty: { gt: 0 },
  stockStatus: { in: purchasableStockStatuses },
} satisfies Prisma.ProductVariantWhereInput;
