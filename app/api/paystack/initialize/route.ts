import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  calculateCartTotal,
  getPaystackCurrency,
  initializePaystackTransaction,
} from '@/lib/paystack';
import { getZeroValuePayment } from '@/lib/orders';
import type { CartItem } from '@/app/actions/cart';
import { getApiUser } from '@/lib/auth';
import { sameOriginOrError } from '@/lib/security';
import { recordConfirmedOrder } from '@/lib/orders';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  const originError = sameOriginOrError(request);
  if (originError) return originError;
  // Payment initialization is authenticated because the cart and checkout
  // intent are tied to the signed-in account.
  const session = await getApiUser();
  if (!session) {
    return NextResponse.json(
      { error: 'You must be signed in to purchase.' },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'A valid request body is required.' }, { status: 400 });
  }

  const email =
    body && typeof body === 'object' && 'email' in body && typeof body.email === 'string'
      ? body.email.trim()
      : '';
  const address =
    body && typeof body === 'object' && 'address' in body && typeof body.address === 'string'
      ? body.address.trim()
      : '';

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
  }

  if (!address) {
    return NextResponse.json({ error: 'Select a delivery address.' }, { status: 400 });
  }

  try {
    const cookieStore = await cookies();
    const user = await prisma.user.findUnique({
      where: { email: session.email },
      select: { id: true, address: true },
    });
    if (!user?.address.includes(address)) {
      return NextResponse.json({ error: 'Select a saved delivery address.' }, { status: 400 });
    }

    const rawCart = cookieStore.get('portland-cart')?.value;
    let parsedCart: unknown;
    try {
      parsedCart = rawCart ? JSON.parse(rawCart) : [];
    } catch {
      return NextResponse.json({ error: 'Your cart is invalid. Please rebuild it.' }, { status: 400 });
    }

    if (!Array.isArray(parsedCart) || parsedCart.length === 0) {
      return NextResponse.json({ error: 'Your cart is empty.' }, { status: 400 });
    }

    // Read only product IDs and quantities from the cookie. Names, images,
    // prices, and stock are rebuilt from the database below.
    const requestedItems = parsedCart.map((item) => {
      if (!item || typeof item !== 'object') {
        throw new Error('The cart contains invalid items.');
      }
      const value = item as Record<string, unknown>;
      const productId = Number(value.productId);
      const quantity = Number(value.quantity);
      if (!Number.isInteger(productId) || productId < 1 || !Number.isInteger(quantity) || quantity < 1) {
        throw new Error('The cart contains invalid quantities.');
      }
      return { productId, quantity };
    });

    const products = await prisma.product.findMany({
      where: { id: { in: requestedItems.map((item) => item.productId) } },
    });
    const productsById = new Map(products.map((product) => [product.id, product]));
    const cart: CartItem[] = [];

    // Snapshot the canonical catalog state so later callbacks cannot be
    // affected by cookie tampering or a product price changing mid-payment.
    for (const requestedItem of requestedItems) {
      const product = productsById.get(requestedItem.productId);
      if (!product) {
        throw new Error('One or more products are no longer available.');
      }
      if ((product.current_stock ?? 0) < requestedItem.quantity) {
        throw new Error(`Insufficient stock for ${product.item_description || product.code}.`);
      }
      cart.push({
        productId: String(product.id),
        productModel: 'Product',
        name: product.item_description || product.code,
        price: product.price ?? 0,
        image: product.Image_URL ?? undefined,
        quantity: requestedItem.quantity,
      });
    }

    if (cart.length === 0) {
      return NextResponse.json({ error: 'Your cart is empty.' }, { status: 400 });
    }

    const total = calculateCartTotal(cart);

    if (!Number.isFinite(total) || total < 0) {
      return NextResponse.json(
        { error: 'The cart total cannot be negative.' },
        { status: 400 },
      );
    }

    const reference = `portland_${crypto.randomUUID()}`;

    // This intent is the server-owned source of truth for amount, cart, user,
    // and delivery address during callback/webhook reconciliation.
    await prisma.checkoutIntent.create({
      data: {
        reference,
        userEmail: session.email,
        userId: user.id,
        email,
        amount: total,
        currency: getPaystackCurrency(),
        address,
        cart: JSON.parse(JSON.stringify(cart)),
      },
    });

    if (total === 0) {
      // Paystack cannot process a zero-value charge, so finalize free orders
      // through the same idempotent order service without a provider redirect.
      await recordConfirmedOrder(
        getZeroValuePayment(reference, getPaystackCurrency()),
      );
      cookieStore.delete('portland-cart');

      return NextResponse.json({
        redirectUrl: `/cart/checkout/complete?reference=${encodeURIComponent(reference)}`,
      });
    }

    const transaction = await initializePaystackTransaction({
      email,
      amount: total,
      reference,
      callbackUrl: new URL(
        '/api/paystack/callback',
        request.url,
      ).toString(),
      metadata: {
        customer_email: email,
        delivery_address: address,
        item_count: cart.reduce((count, item) => count + item.quantity, 0),
        reference,
      },
    });

    if (!transaction.status || !transaction.data?.authorization_url) {
      throw new Error(transaction.message || 'Paystack did not return a checkout URL');
    }

    return NextResponse.json({
      authorizationUrl: transaction.data.authorization_url,
      reference,
    });
  } catch (error) {
    console.error('Paystack initialization failed:', error);
    const message =
      error instanceof Error ? error.message : 'Unable to start payment. Please try again.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
