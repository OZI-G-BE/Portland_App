import { prisma } from '../lib/prisma';

async function main() {
  const products = await prisma.product.findMany({
    select: { id: true, code: true, current_stock: true, total: true },
    orderBy: { id: 'asc' },
  });
  const duplicateCodes = new Map<string, number[]>();
  const issues: string[] = [];

  for (const product of products) {
    const ids = duplicateCodes.get(product.code) ?? [];
    ids.push(product.id);
    duplicateCodes.set(product.code, ids);

    if ((product.current_stock ?? 0) < 0 || (product.total ?? 0) < 0) {
      issues.push(`Product ${product.id} (${product.code}) has negative stock or total.`);
    }
    if (product.current_stock !== null && product.total !== null && product.current_stock > product.total) {
      issues.push(`Product ${product.id} (${product.code}) has current_stock above total.`);
    }
  }

  for (const [code, ids] of duplicateCodes) {
    if (ids.length > 1) {
      issues.push(`Product code ${code} is duplicated by IDs ${ids.join(', ')}.`);
    }
  }

  if (issues.length > 0) {
    console.error(`Inventory reconciliation found ${issues.length} issue(s):`);
    for (const issue of issues) console.error(`- ${issue}`);
    process.exitCode = 1;
    return;
  }

  console.log(`Inventory reconciliation passed for ${products.length} product(s).`);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
