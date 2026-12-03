import { PrismaClient } from '@prisma/client';

async function main() {
  const prisma = new PrismaClient();
  try {
    const cats = await prisma.category.findMany({
      where: { parentId: null },
      select: {
        id: true, name: true, slug: true,
        _count: { select: { listings: true } },
        children: { select: { id: true, name: true, slug: true, _count: { select: { listings: true } } } },
      },
      take: 20,
    });

    console.log('ROOT CATEGORIES:');
    for (const c of cats) {
      console.log(`  [${c.slug}] ${c.name} → ${c._count.listings} direct listings`);
      for (const child of c.children) {
        console.log(`      [${child.slug}] ${child.name} → ${child._count.listings} listings`);
      }
    }

    const totalListings = await prisma.listing.count();
    const activeListings = await prisma.listing.count({ where: { status: 'ACTIVE' } });
    console.log(`\nTotal listings: ${totalListings}, Active: ${activeListings}`);

    // Check images
    const withImages = await prisma.listing.count({ where: { images: { some: {} } } });
    console.log(`Listings with images: ${withImages}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(console.error);
