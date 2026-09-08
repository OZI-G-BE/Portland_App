import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  calculateCartTotal,
  initializePaystackTransaction,
  parseCart,
} from '@/lib/paystack';

export async function POST(request: Request) {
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

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
  }

  try {
    const cookieStore = await cookies();
    const cart = parseCart(cookieStore.get('portland-cart')?.value);
    if (cart.length === 0) {
      return NextResponse.json({ error: 'Your cart is empty.' }, { status: 400 });
    }

    const total = calculateCartTotal(cart);

    if (!Number.isFinite(total) || total <= 0) {
      return NextResponse.json(
        { error: 'The cart total must be greater than zero.' },
        { status: 400 },
      );
    }

    const reference = `portland_${crypto.randomUUID()}`;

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
        item_count: cart.reduce((count, item) => count + item.quantity, 0),
        cart,
      },
    });

    if (!transaction.status || !transaction.data?.authorization_url) {
      throw new Error(transaction.message || 'Paystack did not return a checkout URL');
    }

    return NextResponse.json({
      authorizationUrl: transaction.data.authorization_url,
    });
  } catch (error) {
    console.error('Paystack initialization failed:', error);
    const message =
      error instanceof Error ? error.message : 'Unable to start payment. Please try again.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
