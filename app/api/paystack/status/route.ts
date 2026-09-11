import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { verifyPaystackTransaction } from '@/lib/paystack';

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'You must be signed in.' }, { status: 401 });
  }

  const reference = new URL(request.url).searchParams.get('reference');
  if (!reference) {
    return NextResponse.json({ error: 'A payment reference is required.' }, { status: 400 });
  }

  try {
    const result = await verifyPaystackTransaction(reference);
    const status = result.data?.status?.toLowerCase();

    if (result.status && status === 'success') {
      return NextResponse.json({ status: 'success' });
    }

    if (status === 'failed' || status === 'declined' || status === 'abandoned') {
      return NextResponse.json({
        status: 'failed',
        message: result.data?.gateway_response || result.message || 'The payment was declined.',
      });
    }

    return NextResponse.json({ status: 'pending' });
  } catch (error) {
    console.error('Paystack status check failed:', error);
    return NextResponse.json({ status: 'pending' });
  }
}
