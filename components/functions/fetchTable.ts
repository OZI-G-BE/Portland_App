import { prisma } from '@/lib/prisma';

export type ProductFilter =
  | { manufacturerName: string }
  | { categoryName: string }
  | undefined;

export async function fetchProducts(
  filter?: ProductFilter,
  pagination?: { skip: number; take: number },
) {
  // Keep all catalog reads in one place so relation filters stay consistent
  // across the home page, navigation, and product listing routes.
  const where = filter && 'manufacturerName' in filter
    ? { manufacturer: { name: filter.manufacturerName } }
    : filter && 'categoryName' in filter
      ? { category: { name: filter.categoryName } }
      : undefined;

  // Page and count at the database level instead of loading every matching
  // row and slicing in memory.
  const [items, totalCount] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        manufacturer: true,
        category: true,
      },
      orderBy: { id: 'asc' },
      skip: pagination?.skip,
      take: pagination?.take,
    }),
    prisma.product.count({ where }),
  ]);

  return { items, totalCount };
}

export function fetchProductById(id: number) {
  return prisma.product.findUnique({
    where: { id },
    include: {
      manufacturer: true,
      category: true,
    },
  });
}