import { prisma } from '@/lib/prisma';

export type ProductFilter =
  | { manufacturerName: string }
  | { categoryName: string }
  | undefined;

export async function fetchProducts(filter?: ProductFilter) {
  // Keep all catalog reads in one place so relation filters stay consistent
  // across the home page, navigation, and product listing routes.
  const where = filter && 'manufacturerName' in filter
    ? { manufacturer: { name: filter.manufacturerName } }
    : filter && 'categoryName' in filter
      ? { category: { name: filter.categoryName } }
      : undefined;

  return prisma.product.findMany({
    where,
    include: {
      manufacturer: true,
      category: true,
    },
    orderBy: { id: 'asc' },
  });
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