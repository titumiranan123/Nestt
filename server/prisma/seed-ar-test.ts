import 'dotenv/config';
import { access } from 'node:fs/promises';
import { PrismaClient } from '@prisma/client';
import { demoProducts } from './product-detail-demo-catalog.ts';

// Keep existing test product URLs stable while using matching GLB/USDZ pairs.
const keys = ['sofa', 'chair', 'coffee-table', 'side-table', 'shelves', 'plant', 'books', 'vase', 'mirror', 'chair-second'];
const items = demoProducts.map((product, index) => ({ key: keys[index], product }));

const db = new PrismaClient();
try {
  if (process.env.NODE_ENV === 'production') throw new Error('AR test products must not be seeded in production.');
  if (items.length !== keys.length) throw new Error('Expected ten AR test products.');
  for (const { product } of items) {
    for (const extension of ['glb', 'usdz']) await access(new URL(`../../web/public/assets/demo-catalog/${product.slug}/standard.${extension}`, import.meta.url));
  }
  await db.$transaction(async (tx) => {
    const category = await tx.category.upsert({ where: { slug: 'ar-test-samples' }, create: { slug: 'ar-test-samples', name: 'AR test samples' }, update: {} });
    if (!category.isPublished || category.deletedAt) throw new Error('AR test category is not published.');
    for (const [index, { key, product: sample }] of items.entries()) {
      const slug = `ar-test-${key}`;
      const existing = await tx.product.findUnique({ where: { slug }, select: { tags: true } });
      if (existing && !existing.tags.includes('ar-test-seed')) throw new Error(`Product slug ${slug} is already in use.`);
      const data = { name: `AR Test – ${sample.name}`, categoryId: category.id, tags: ['ar-test-seed'], description: 'Sample model for AR testing only; not an actual Nestt product.', status: 'active' as const, isPriceOnRequest: true, sortOrder: index, deletedAt: null };
      const product = await tx.product.upsert({ where: { slug }, create: { slug, ...data }, update: data });
      const sku = `AR-TEST-${key.toUpperCase()}`;
      const prior = await tx.productVariant.findUnique({ where: { sku }, select: { productId: true } });
      if (prior && prior.productId !== product.id) throw new Error(`SKU ${sku} is already in use.`);
      const asset = { modelUrl: `/assets/demo-catalog/${sample.slug}/standard.glb`, usdzUrl: `/assets/demo-catalog/${sample.slug}/standard.usdz`, dimensionsMm: [...sample.dimensions], dimensionsVerified: false, placement: 'floor', isPublished: true };
      const variant = { name: 'Sample', slug: `${slug}-sample`, status: 'active' as const, isDefault: true, price: 0, stockQty: 0, deletedAt: null };
      await tx.productVariant.upsert({ where: { sku }, create: { sku, productId: product.id, ...variant, arAsset: { create: asset } }, update: { ...variant, arAsset: { upsert: { create: asset, update: asset } } } });
    }
  }, { timeout: 60000 });
  console.log(`Seeded ${items.length} AR test products (10 unique models).`);
} finally { await db.$disconnect(); }
