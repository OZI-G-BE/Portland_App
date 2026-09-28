import { unstable_cache } from 'next/cache';
import { prisma } from '@/lib/prisma';

export const getHeaderNavigation = unstable_cache(
  async () => {
    const [manufacturers, categories] = await Promise.all([
      prisma.manufacturer.findMany({ orderBy: { name: 'asc' } }),
      prisma.category.findMany({ orderBy: { name: 'asc' } }),
    ]);

    return { manufacturers, categories };
  },
  ['header-navigation'],
  {
    revalidate: 300,
    tags: ['catalog-header'],
  },
);
