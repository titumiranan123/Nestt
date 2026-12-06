import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
const db = new PrismaClient();
// Terms describe furniture already present in the Nestt catalog. The links
// search within their parent category instead of pointing to invented slugs.
const options: Record<string, [string, string][]> = {
  'sofas-sectionals': [['Sofas', 'sofa'], ['Sectionals', 'sectional'], ['Loveseats', 'loveseat'], ['Sleeper Sofas', 'sleeper']],
  'tables': [['Coffee Tables', 'coffee table'], ['Dining Tables', 'dining table'], ['Side Tables', 'side table'], ['Desks', 'desk'], ['Console Tables', 'console table']],
  'chairs-ottomans': [['Dining Chairs', 'dining chair'], ['Lounge Chairs', 'lounge chair'], ['Accent Chairs', 'accent chair'], ['Armchairs', 'armchair'], ['Ottomans', 'ottoman']],
  'storage-cabinets': [['Cabinets', 'cabinet'], ['Dressers', 'dresser'], ['Sideboards', 'sideboard'], ['Bookcases', 'bookcase'], ['Nightstands', 'nightstand']],
  'rugs-decor': [['Area Rugs', 'rug'], ['Cushions', 'cushion'], ['Vases', 'vase'], ['Throws', 'throw']],
  'lighting': [['Floor Lamps', 'floor lamp'], ['Table Lamps', 'table lamp'], ['Pendant Lights', 'pendant'], ['Wall Lights', 'sconce']],
  'beds-bedroom': [['Queen Beds', 'queen bed'], ['King Beds', 'king bed'], ['Storage Beds', 'storage'], ['Bed Frames', 'bed frame']],
};
try {
  const result = await db.$transaction(async tx => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(51422877)`;
    const menu = await tx.navigationMenu.findUnique({ where: { location: 'HEADER' }, include: { items: { include: { category: { select: { slug: true } } } } } });
    if (!menu) throw new Error('Create the HEADER menu before adding submenu links.');
    let created = 0, skipped = 0;
    for (const parent of menu.items) {
      const slug = parent.category?.slug;
      if (!slug || !options[slug] || !parent.parentId) continue;
      // Do not alter or append to a group already edited by an administrator.
      if (menu.items.some(item => item.parentId === parent.id)) { skipped++; continue; }
      for (const [sortOrder, [label, query]] of options[slug].entries()) {
        const url = `/products?category=${encodeURIComponent(slug)}&q=${encodeURIComponent(query)}`;
        await tx.navigationItem.create({ data: { menuId: menu.id, parentId: parent.id, label, type: 'PAGE', url, sortOrder } });
        created++;
      }
    }
    return { created, skipped };
  }, { timeout: 30000 });
  console.info(`Added ${result.created} submenu links; left ${result.skipped} existing groups unchanged.`);
} finally { await db.$disconnect(); }
