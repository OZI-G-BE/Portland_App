import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { verifyPaystackTransaction } from '@/lib/paystack';
import { recordConfirmedOrder } from '@/lib/orders';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const reference = url.searchParams.get('reference');

  if (!reference) {
    return NextResponse.redirect(
      new URL('/cart/checkout/complete', request.url),
    );
  }

  try {
    const result = await verifyPaystackTransaction(reference);

    // The callback is a browser navigation helper, but the webhook is not
    // guaranteed to reach this server (e.g. local/test environments without
    // a public callback URL), so it also finalizes the order using only
    // provider-verified amount/currency. recordConfirmedOrder is idempotent,
    // so a later webhook delivery for the same reference is a no-op.
    if (result.status && result.data?.status === 'success') {
      const cookieStore = await cookies();
      cookieStore.delete('portland-cart');

      await recordConfirmedOrder({
        reference,
        amountMinor: result.data.amount,
        currency: result.data.currency,
      });
    }
  } catch (error) {
    console.error('Paystack callback failed:', error);
  }

  const completeUrl = new URL('/cart/checkout/complete', request.url);
  completeUrl.searchParams.set('reference', reference);

  return NextResponse.redirect(completeUrl);
}