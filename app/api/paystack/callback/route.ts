import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { verifyPaystackTransaction } from '@/lib/paystack';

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

    // The callback is a browser navigation helper: it clears the cart and
    // forwards the reference, while order fulfillment remains idempotent.
    if (result.status && result.data?.status === 'success') {
      const cookieStore = await cookies();
      cookieStore.delete('portland-cart');
    }
  } catch (error) {
    console.error('Paystack callback failed:', error);
  }

  const completeUrl = new URL('/cart/checkout/complete', request.url);
  completeUrl.searchParams.set('reference', reference);

  return NextResponse.redirect(completeUrl);
}