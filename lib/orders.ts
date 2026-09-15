import type { CartItem } from '@/app/actions/cart';
import { parseCart } from '@/lib/paystack';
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
  fallbackCart: CartItem[] = [],
) {
  // Order creation, customer update, and stock deduction must succeed or fail
  // together. The reference check also makes callback/webhook retries safe.
  return prisma.$transaction(async (transaction) => {
    const existingOrder = await transaction.order.findUnique({
      where: { reference: payment.reference },
    });

    if (existingOrder) {
      return existingOrder;
    }

    // Prefer the server-side checkout snapshot; fallbackCart exists only for
    // older references created before CheckoutIntent was introduced.
    const intent = await transaction.checkoutIntent.findUnique({
      where: { reference: payment.reference },
    });
    const cart = intent ? parseCart(JSON.stringify(intent.cart)) : fallbackCart;
    const amount = intent?.amount ?? payment.amount;
    const currency = intent?.currency ?? payment.currency;
    const email = intent?.email ?? payment.email;
    const address = intent?.address ?? payment.address;

    if (intent && (payment.amount !== intent.amount || payment.currency !== intent.currency)) {
      throw new Error('Payment amount or currency does not match the checkout intent.');
    }

    const customer = await transaction.customer.upsert({
      where: { email },
      update: address ? { address: { push: address } } : {},
      create: {
        name: email,
        email,
        address: address ? [address] : [],
      },
    });

    const order = await transaction.order.create({
      data: {
        reference: payment.reference,
        customerId: customer.id,
        amount,
        currency,
        deliveryAddress: address ?? '',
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

    // The stock predicate makes the decrement conditional, preventing stock
    // from going negative when two orders race for the last units.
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

    if (intent) {
      await transaction.checkoutIntent.update({
        where: { id: intent.id },
        data: { status: 'FULFILLED' },
      });
    }

    return order;
  }, {
    maxWait: 10_000,
    timeout: 30_000,
  });
}
