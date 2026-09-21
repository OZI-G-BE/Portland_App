import { parseCart } from '@/lib/paystack';
import { fromPaystackMinorUnits, toPaystackMinorUnits } from '@/lib/money';
import { prisma } from '@/lib/prisma';
import { sendTransactionalEmail } from '@/lib/email';

type PaymentDetails = {
  reference: string;
  amountMinor: number;
  currency: string;
};

export async function recordConfirmedOrder(
  payment: PaymentDetails,
) {
  // Order creation, customer update, and stock deduction must succeed or fail
  // together. The reference check also makes callback/webhook retries safe.
  const result = await prisma.$transaction(async (transaction) => {
    const existingOrder = await transaction.order.findUnique({
      where: { reference: payment.reference },
    });

    if (existingOrder) {
      return { order: existingOrder, intent: null, customer: null };
    }

    const intent = await transaction.checkoutIntent.findUnique({
      where: { reference: payment.reference },
    });
    if (!intent) {
      throw new Error('Checkout intent not found for payment reference.');
    }

    const amount = fromPaystackMinorUnits(payment.amountMinor);
    const currency = payment.currency.toUpperCase();
    const expectedCurrency = intent.currency.toUpperCase();
    if (
      amount !== intent.amount ||
      currency !== expectedCurrency ||
      payment.amountMinor !== toPaystackMinorUnits(intent.amount)
    ) {
      throw new Error('Payment amount or currency does not match the checkout intent.');
    }

    const cart = parseCart(JSON.stringify(intent.cart));
    const email = intent.email;
    const address = intent.address;
    const linkedCustomer = intent.userId
      ? await transaction.customer.findUnique({ where: { userId: intent.userId } })
      : null;
    const customer = linkedCustomer
      ? (address
          ? await transaction.$executeRaw`
              UPDATE "Customer"
              SET "address" = array_append("address", ${address})
              WHERE "id" = ${linkedCustomer.id}
                AND NOT (${address} = ANY("address"))
            `.then(() => transaction.customer.findUniqueOrThrow({ where: { id: linkedCustomer.id } }))
          : linkedCustomer)
      : await transaction.customer.upsert({
          where: { email },
          update: intent.userId ? { userId: intent.userId } : {},
          create: {
            name: email,
            email,
            userId: intent.userId,
            address: address ? [address] : [],
          },
        });

    if (!linkedCustomer && address) {
      await transaction.$executeRaw`
        UPDATE "Customer"
        SET "address" = array_append("address", ${address})
        WHERE "id" = ${customer.id}
          AND NOT (${address} = ANY("address"))
      `;
    }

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

      const stock = await transaction.product.findUniqueOrThrow({
        where: { id: productId },
        select: { current_stock: true },
      });
      const stockAfter = stock.current_stock ?? 0;
      await transaction.inventoryAdjustment.create({
        data: {
          productId,
          quantityDelta: -item.quantity,
          stockBefore: stockAfter + item.quantity,
          stockAfter,
          reason: `Order ${payment.reference}`,
          source: 'ORDER',
          actorEmail: intent.email,
        },
      });
    }

    await transaction.checkoutIntent.update({
      where: { id: intent.id },
      data: { status: 'FULFILLED' },
    });

    return { order, intent, customer };
  }, {
    maxWait: 10_000,
    timeout: 30_000,
  }).catch(async (error: unknown) => {
    // Two identical webhook deliveries can race before either transaction
    // commits. The unique reference is the final idempotency guard.
    if (isUniqueReferenceError(error)) {
      const existingOrder = await prisma.order.findUnique({
        where: { reference: payment.reference },
      });
      if (existingOrder) {
        return { order: existingOrder, intent: null, customer: null };
      }
    }
    throw error;
  });

  if (result.intent) {
    await sendTransactionalEmail('confirmation', {
      reference: result.order.reference,
      customerName: result.customer.name,
      email: result.intent.email,
      amount: result.order.amount,
      currency: result.order.currency,
      status: result.order.status,
    });
  }

  return result.order;
}

function isUniqueReferenceError(error: unknown): error is { code: string } {
  return Boolean(
    error &&
      typeof error === 'object' &&
      'code' in error &&
      error.code === 'P2002',
  );
}

export function getZeroValuePayment(reference: string, currency: string): PaymentDetails {
  return { reference, amountMinor: 0, currency };
}
