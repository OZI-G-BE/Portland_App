import { prisma } from '@/lib/prisma';

export type ProductFilter = {
  manufacturerName?: string;
  categoryName?: string;
  categoryId?: number;
  excludeId?: number;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
};

export type ProductSort = 'newest' | 'price-asc' | 'price-desc' | 'name-asc';

export async function fetchProducts(
  filter?: ProductFilter,
  pagination?: { skip: number; take: number },
  sort: ProductSort = 'newest',
) {
  // Keep all catalog reads in one place so relation filters stay consistent
  // across the home page, navigation, and product listing routes.
  const where = {
    ...(filter?.manufacturerName ? { manufacturer: { name: filter.manufacturerName } } : {}),
    ...(filter?.categoryName ? { category: { name: filter.categoryName } } : {}),
    ...(filter?.categoryId ? { categoryId: filter.categoryId } : {}),
    ...(filter?.excludeId ? { id: { not: filter.excludeId } } : {}),
    ...(filter?.inStock ? { current_stock: { gt: 0 } } : {}),
    ...(filter?.minPrice !== undefined || filter?.maxPrice !== undefined
      ? {
          price: {
            ...(filter.minPrice !== undefined ? { gte: filter.minPrice } : {}),
            ...(filter.maxPrice !== undefined ? { lte: filter.maxPrice } : {}),
          },
        }
      : {}),
    ...(filter?.search
      ? {
          OR: [
            { code: { contains: filter.search, mode: 'insensitive' as const } },
            { item_description: { contains: filter.search, mode: 'insensitive' as const } },
            { collection: { contains: filter.search, mode: 'insensitive' as const } },
          ],
        }
      : {}),
  };

  const orderBy = sort === 'price-asc'
    ? [{ price: { sort: 'asc' as const, nulls: 'last' as const } }, { id: 'asc' as const }]
    : sort === 'price-desc'
      ? [{ price: { sort: 'desc' as const, nulls: 'last' as const } }, { id: 'asc' as const }]
      : sort === 'name-asc'
        ? [{ item_description: 'asc' as const }, { id: 'asc' as const }]
        : [{ id: 'desc' as const }];

  // Page and count at the database level instead of loading every matching
  // row and slicing in memory.
  const [items, totalCount] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        manufacturer: true,
        category: true,
      },
      orderBy,
      skip: pagination?.skip,
      take: pagination?.take,
    }),
    prisma.product.count({ where }),
  ]);

  return { items, totalCount };
}

export function fetchRelatedProducts(categoryId: number, excludeId: number) {
  return fetchProducts(
    { categoryId, excludeId, inStock: true },
    { skip: 0, take: 4 },
    'newest',
  );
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