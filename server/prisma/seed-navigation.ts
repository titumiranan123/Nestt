import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();
// Only link categories that exist in the Nestt catalog. Do not create fake
// subcategories or overwrite menu content already managed in the dashboard.
const rooms = [
  { label: 'Living Room', categories: ['sofas-sectionals', 'tables', 'chairs-ottomans', 'storage-cabinets', 'rugs-decor', 'lighting'] },
  { label: 'Bedroom', categories: ['beds-bedroom', 'storage-cabinets', 'lighting', 'rugs-decor'] },
  { label: 'Dining', categories: ['tables', 'chairs-ottomans', 'storage-cabinets', 'lighting'] },
  { label: 'Office', categories: ['tables', 'chairs-ottomans', 'storage-cabinets', 'lighting'] },
];

try {
  const result = await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(51422877)`;
    const existing = await tx.navigationMenu.findUnique({ where: { location: 'HEADER' }, select: { id: true } });
    if (existing) return { skipped: true, menuId: existing.id, count: 0, missing: [] as string[] };
    const slugs = [...new Set(rooms.flatMap((room) => room.categories))];
    const categories = await tx.category.findMany({ where: { slug: { in: slugs }, isPublished: true, deletedAt: null }, select: { id: true, slug: true, name: true } });
    const bySlug = new Map(categories.map((category) => [category.slug, category]));
    const missing = slugs.filter((slug) => !bySlug.has(slug));
    if (!categories.length) throw new Error('No published furniture categories found. Seed or publish categories first.');
    const menu = await tx.navigationMenu.create({ data: { name: 'Main Navigation', location: 'HEADER', isPublished: true } });
    let count = 0;
    for (const [sortOrder, room] of rooms.entries()) {
      const parent = await tx.navigationItem.create({ data: { menuId: menu.id, label: room.label, type: 'PAGE', url: '/products', sortOrder } });
      count++;
      for (const [index, slug] of room.categories.entries()) {
        const category = bySlug.get(slug);
        if (!category) continue;
        await tx.navigationItem.create({ data: { menuId: menu.id, parentId: parent.id, label: category.name, type: 'CATEGORY', categoryId: category.id, sortOrder: index } });
        count++;
      }
    }
    return { skipped: false, menuId: menu.id, count, missing };
  }, { timeout: 30000 });
  if (result.skipped) console.info('HEADER menu already exists; no existing navigation was changed.');
  else console.info(`Created HEADER menu with ${result.count} items.${result.missing.length ? ` Missing categories skipped: ${result.missing.join(', ')}.` : ''}`);
} finally {
  await db.$disconnect();
}
