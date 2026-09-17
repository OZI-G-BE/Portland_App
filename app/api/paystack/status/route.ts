import { NextResponse } from 'next/server';
import { getApiUser } from '@/lib/auth';
import { verifyPaystackTransaction } from '@/lib/paystack';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  const session = await getApiUser();
  if (!session) {
    return NextResponse.json({ error: 'You must be signed in.' }, { status: 401 });
  }

  const reference = new URL(request.url).searchParams.get('reference');
  if (!reference) {
    return NextResponse.json({ error: 'A payment reference is required.' }, { status: 400 });
  }

  // Do not allow a customer to probe payment references belonging to another
  // account; admins may inspect any intent for operational support.
  const intent = await prisma.checkoutIntent.findUnique({
    where: { reference },
    select: { userEmail: true },
  });
  if (!intent || (session.role !== 'admin' && intent.userEmail !== session.email)) {
    return NextResponse.json({ error: 'Payment reference not found.' }, { status: 404 });
  }

  try {
    const result = await verifyPaystackTransaction(reference);
    const status = result.data?.status?.toLowerCase();

    if (result.status && status === 'success') {
      return NextResponse.json({ status: 'success' });
    }

    if (status === 'failed' || status === 'declined' || status === 'abandoned') {
      // Mark the intent terminal so it stops showing as an open/pending
      // checkout once Paystack has definitively rejected or timed it out.
      await prisma.checkoutIntent.updateMany({
        where: { reference, status: 'PENDING' },
        data: { status: status === 'abandoned' ? 'ABANDONED' : 'FAILED' },
      });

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
