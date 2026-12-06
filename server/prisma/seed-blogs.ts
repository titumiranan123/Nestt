import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

// Local demo content only. Existing articles and categories are never overwritten.
if (process.env.NODE_ENV === 'production') throw new Error('Blog demo seed cannot run in production.');
const db = new PrismaClient();
const authorId = 'c0cd0000-0000-4000-8000-000000000001';
const articles = [
  {
    slug: 'living-room-that-feels-like-home', title: 'How to create a living room that feels like home', category: { slug: 'living-room', name: 'Living Room' },
    excerpt: 'A thoughtful mix of comfort, natural materials and personal details can turn your living room into a space you love coming home to.',
    coverImage: '/assets/blog/living-room.png', readingTimeMin: 5, isFeatured: true,
    content: `Your living room is more than a place to sit. It is where you unwind after a long day, welcome friends and share everyday moments. A comfortable room does not need to be perfect; it needs to work for the people who use it.

## Start with comfort

Begin with the way you live. If family movie nights are a regular ritual, choose seating that gives everyone room to settle in. In a smaller space, a compact sofa and a movable accent chair can offer flexibility without crowding the room. Leave enough space around each piece to move easily.

## Bring in natural materials

Wood, cotton and woven textures add warmth and make a space feel grounded. Try a timber coffee table beside a soft upholstered sofa, then add a rug to bring the seating area together. A few materials repeated throughout the room create a calm, connected look.

> The best living rooms feel personal: a thoughtful mix of comfort, function and the things you love.

## Layer the lighting

A single overhead light can feel harsh in the evening. Add a floor lamp near your favourite reading spot and a table lamp where you want a softer glow. Choose warm light and place sources at different heights to make the room feel more inviting.

## Make it yours

Finish with pieces that tell your story: a favourite photograph, a stack of well-loved books or a plant in a simple pot. Give each object room to breathe, and let your space change as your life does.`
  },
  {
    slug: 'create-a-restful-bedroom', title: 'Simple ways to create a more restful bedroom', category: { slug: 'bedroom', name: 'Bedroom' },
    excerpt: 'From a comfortable bed to calmer lighting, small thoughtful changes can make your bedroom feel like a welcome retreat.',
    coverImage: '/assets/blog/bedroom.png', readingTimeMin: 4, isFeatured: false,
    content: `A restful bedroom begins with a little breathing room. The aim is not to create a picture-perfect space, but one that helps you slow down and feel comfortable at the end of the day.

## Find the right foundation

Choose a bed that fits both your room and your routine. Measure the space around it, including the route to doors and wardrobes, before deciding on a size. A simple bedside surface keeps a lamp, a book and a glass of water within easy reach.

## Soften the space

Layer breathable bedding with a light throw and cushions that are easy to move. Natural textures and a restrained colour palette help the room feel connected, while allowing you to add personality through a favourite fabric or artwork.

> A calm bedroom is built around the small things that help you rest.

## Make storage work harder

Give everyday essentials a clear home in a bedside drawer, wardrobe or storage bed. Keeping surfaces mostly clear can make even a compact room feel more spacious. Choose pieces you can reach and use easily every day.

## End with gentle light

Use a bedside lamp for reading and softer evening light. If daylight is strong in the morning, consider curtains that balance privacy with the amount of light you prefer. The best setup is the one that suits your own rhythm.`
  },
  {
    slug: 'choose-the-right-dining-table', title: 'How to choose the right dining table for your home', category: { slug: 'dining-room', name: 'Dining Room' },
    excerpt: 'A practical guide to choosing a dining table that fits your space, your everyday routine and the people around it.',
    coverImage: '/assets/blog/dining-room.png', readingTimeMin: 5, isFeatured: false,
    content: `A dining table is often the setting for much more than meals. It might hold a morning cup of tea, a homework session or a long conversation with friends. The right table makes all of those moments feel easy.

## Start with your measurements

Measure the room and mark the table footprint on the floor. Allow enough space to pull out chairs and walk around them comfortably. Remember to check doorways and corridors too, so your chosen piece can make its way into your home.

## Consider how you gather

Think about the number of people who use the table every day as well as the occasions when you host. A round table can encourage conversation in a compact room, while a rectangular table may suit a longer space or a larger household.

> The right table makes room for everyday meals and the moments that linger afterwards.

## Choose materials for your routine

Wood brings natural warmth and individual character to a room. Consider the finish and care instructions alongside the look you love, and think about how the surface will be used. Placemats and prompt attention to spills can help keep a table looking its best.

## Complete the setting

Pair your table with chairs that are comfortable enough for an unhurried meal. Check the height and spacing, then add a pendant or a simple centrepiece without making the surface feel crowded. Leave room for the people and stories that matter most.`
  },
];

try {
  await db.$transaction(async tx => {
    const author = await tx.user.upsert({ where: { id: authorId }, update: {}, create: { id: authorId, name: 'Nestt Editorial' } });
    for (const [index, article] of articles.entries()) {
      const category = await tx.blogCategory.upsert({ where: { slug: article.category.slug }, update: {}, create: { ...article.category, displayOrder: index } });
      await tx.blog.upsert({ where: { slug: article.slug }, update: {}, create: {
        slug: article.slug, title: article.title, excerpt: article.excerpt, content: article.content, coverImage: article.coverImage,
        status: 'PUBLISHED', isFeatured: article.isFeatured, readingTimeMin: article.readingTimeMin,
        metaTitle: `${article.title} | Nestt Journal`, metaDescription: article.excerpt,
        publishedAt: new Date(Date.now() - index * 86400000), authorId: author.id, categoryId: category.id,
      } });
    }
  });
  console.info(`Blog seed complete: ${articles.length} articles checked. Existing records were preserved.`);
} finally { await db.$disconnect(); }
