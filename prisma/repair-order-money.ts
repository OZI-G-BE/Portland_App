import { prisma } from '../lib/prisma';

function readOption(name: string) {
  const prefix = `--${name}=`;
  return process.argv.find((argument) => argument.startsWith(prefix))?.slice(prefix.length);
}

async function main() {
  const multiplier = Number(readOption('multiplier'));
  const orderIds = (readOption('order-ids') || '')
    .split(',')
    .filter(Boolean)
    .map(Number);
  const confirmed = process.argv.includes('--confirm');

  if (!Number.isSafeInteger(multiplier) || multiplier < 2) {
    throw new Error('Pass a positive legacy multiplier, for example --multiplier=100.');
  }

  if (
    orderIds.length === 0 ||
    orderIds.some((orderId) => !Number.isSafeInteger(orderId) || orderId < 1)
  ) {
    throw new Error('Pass the affected order IDs explicitly with --order-ids=1,2,3.');
  }

  const orders = await prisma.order.findMany({
    where: { id: { in: orderIds } },
    include: { items: true },
    orderBy: { id: 'asc' },
  });

  if (orders.length !== orderIds.length) {
    throw new Error('One or more requested order IDs were not found; no rows were changed.');
  }

  for (const order of orders) {
    if (order.amount % multiplier !== 0 || order.items.some((item) => item.unitPrice % multiplier !== 0)) {
      throw new Error(`Order ${order.id} contains values that are not divisible by ${multiplier}.`);
    }
  }

  console.table(
    orders.map((order) => ({
      id: order.id,
      reference: order.reference,
      currentAmount: order.amount,
      repairedAmount: order.amount / multiplier,
      itemCount: order.items.length,
    })),
  );

  if (!confirmed) {
    console.log('Dry run only. Re-run with --confirm to apply these exact changes.');
    return;
  }

  await prisma.$transaction(async (transaction) => {
    for (const order of orders) {
      await transaction.order.update({
        where: { id: order.id },
        data: { amount: order.amount / multiplier },
      });

      for (const item of order.items) {
        await transaction.orderItem.update({
          where: { id: item.id },
          data: { unitPrice: item.unitPrice / multiplier },
        });
      }
    }
  });

  console.log(`Repaired ${orders.length} order(s).`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
