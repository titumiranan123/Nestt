import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();
const slides = [
  { id: '4b3b4a53-7b12-44d2-9853-01b454811001', url: '/assets/figma-home/room-living.png', alt: 'A bright living room with a neutral sofa and a timber coffee table' },
  { id: '4b3b4a53-7b12-44d2-9853-01b454811002', url: '/assets/figma-home/hero-banner.png', alt: 'Cognac leather sofa with teal cushions in a warmly styled living room' },
  { id: '4b3b4a53-7b12-44d2-9853-01b454811003', url: '/assets/figma-home/room-dining.png', alt: 'A timber dining table in a sunlit room' },
];
try {
  for (const [sortOrder, slide] of slides.entries()) {
    await db.heroAd.upsert({ where: { id: slide.id }, update: {}, create: {
      id: slide.id, title: 'Quality You Can Feel', description: 'Reimagine your interiors with distinctive furniture, inspiring designs, and details.', buttonText: 'Shop Now', isActive: true, sortOrder,
      assets: { create: { type: 'IMAGE', url: slide.url, alt: slide.alt } },
    } });
  }
  // Video by Max Vakhtbovych, Pexels: https://www.pexels.com/video/a-modern-living-room-7533210/
  const videoUrl = process.env.HERO_SEED_VIDEO_URL?.trim() || '/assets/hero/living-room-video.mp4';
  if (!videoUrl.startsWith('/') || videoUrl.startsWith('//')) {
    const url = URL.parse(videoUrl);
    if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error('HERO_SEED_VIDEO_URL must be a site-relative path or HTTP(S) URL');
  }
  await db.heroAd.upsert({ where: { id: '4b3b4a53-7b12-44d2-9853-01b454811004' }, update: {}, create: {
    id: '4b3b4a53-7b12-44d2-9853-01b454811004', title: 'Quality You Can Feel', description: 'Reimagine your interiors with distinctive furniture, inspiring designs, and details.', buttonText: 'Shop Now', isActive: true, sortOrder: 3,
    assets: { create: { type: 'VIDEO', url: videoUrl, alt: 'A modern living room with a fireplace' } },
  } });
  console.info('Hero image and video seed completed.');
} finally { await db.$disconnect(); }
