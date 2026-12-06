import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();
// Catalogue images are used so every marker references the pictured variant.
const examples = [
  { imageUrl: '/assets/demo-catalog/linden-lounge-chair/standard-hero.webp', title: 'Linden lounge chair' },
  { imageUrl: '/assets/demo-catalog/ellis-round-dining-table/standard-hero.webp', title: 'Ellis dining table' },
  { imageUrl: '/assets/demo-catalog/elmstead-bed-frame/standard-hero.webp', title: 'Elmstead bed frame' },
  { imageUrl: '/assets/demo-catalog/form-office-desk/alternate-hero.webp', title: 'Form office desk' },
];
try {
  if (await db.lookSection.findUnique({ where: { id: 1 } })) {
    console.info('Get the Look already exists; no existing configuration was changed.');
  } else {
    const matches = await Promise.all(examples.map(async example => {
      const variant = await db.productVariant.findFirst({
        where: { status: 'active', deletedAt: null, product: { status: 'active', deletedAt: null }, media: { some: { url: { endsWith: example.imageUrl } } } },
        select: { id: true },
      });
      if (!variant) throw new Error(`No active catalog variant matches ${example.imageUrl}; seed stopped without changes.`);
      return { ...example, variantId: variant.id };
    }));
    await db.$transaction(async tx => {
      await tx.lookSection.create({ data: { id: 1, title: 'Get the look', description: 'Explore furniture for every space in your home.', isPublished: true } });
      for (const [sortOrder, example] of matches.entries()) {
        await tx.look.create({ data: {
          title: example.title, imageUrl: example.imageUrl, imageAlt: example.title, imageWidth: 1200, imageHeight: 900,
          status: 'PUBLISHED', sortOrder,
          hotspots: { create: { x: 0.5, y: 0.5, variantId: example.variantId, sortOrder: 0 } },
        } });
      }
    });
    console.info(`Get the Look seeded with ${matches.length} matching catalog variants.`);
  }
} finally { await db.$disconnect(); }
