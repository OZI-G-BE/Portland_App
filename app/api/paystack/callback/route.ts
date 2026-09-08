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
    const successful =
      result.status && result.data?.status === 'success';

    if (successful) {
      const cookieStore = await cookies();
      cookieStore.delete('portland-cart');
    }
  } catch (error) {
    console.error('Paystack callback verification failed:', error);
  }

  const completeUrl = new URL('/cart/checkout/complete', request.url);
  completeUrl.searchParams.set('reference', reference);

  return NextResponse.redirect(completeUrl);
}