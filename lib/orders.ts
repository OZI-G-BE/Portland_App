import type { CartItem } from '@/app/actions/cart';
import { prisma } from '@/lib/prisma';

type PaymentDetails = {
  reference: string;
  amount: number;
  currency: string;
  email: string;
  address?: string;
};

export async function recordConfirmedOrder(
  payment: PaymentDetails,
  cart: CartItem[],
) {
  return prisma.$transaction(async (transaction) => {
    const existingOrder = await transaction.order.findUnique({
      where: { reference: payment.reference },
    });

    if (existingOrder) {
      return existingOrder;
    }

    const customer = await transaction.customer.upsert({
      where: { email: payment.email },
      update: payment.address ? { address: { push: payment.address } } : {},
      create: {
        name: payment.email,
        email: payment.email,
        address: payment.address ? [payment.address] : [],
      },
    });

    const order = await transaction.order.create({
      data: {
        reference: payment.reference,
        customerId: customer.id,
        amount: payment.amount,
        currency: payment.currency,
        status: 'PAID',
        items: {
          create: cart.map((item) => ({
            productId: Number(item.productId),
            productModel: item.productModel,
            name: item.name,
            unitPrice: item.price,
            quantity: item.quantity,
          })),
        },
      },
    });

    for (const item of cart) {
      const productId = Number(item.productId);
      if (!Number.isInteger(productId) || productId < 1) {
        throw new Error(`Invalid product ID for ${item.name}`);
      }

      if (item.productModel !== 'Product') {
        throw new Error(`Unknown product model: ${item.productModel}`);
      }

      const updated = await transaction.product.updateMany({
        where: { id: productId, current_stock: { gte: item.quantity } },
        data: {
          current_stock: { decrement: item.quantity },
          total: { decrement: item.quantity },
        },
      });

      if (updated.count !== 1) {
        throw new Error(`Insufficient stock for ${item.name}`);
      }
    }

    return order;
  }, {
    maxWait: 10_000,
    timeout: 30_000,
  });
}
