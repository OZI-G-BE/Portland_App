import { NextResponse } from 'next/server';
import { recordConfirmedOrder } from '@/lib/orders';
import { prisma } from '@/lib/prisma';
import { sendTransactionalEmail } from '@/lib/email';
import {
  isValidPaystackSignature,
  type PaystackWebhookEvent,
} from '@/lib/paystack';

export async function POST(request: Request) {
  const payload = await request.text();
  const signature = request.headers.get('x-paystack-signature');

  // Paystack webhooks are server-to-server, so the HMAC signature is the
  // authentication mechanism and must be checked before parsing the payload.
  if (!signature || !isValidPaystackSignature(payload, signature)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  let event: PaystackWebhookEvent;
  try {
    event = JSON.parse(payload) as PaystackWebhookEvent;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  if (event.event === 'refund.processed') {
    // A processed refund moves a fulfilled order to a terminal, non-revenue state.
    await prisma.order.updateMany({
      where: { reference: event.data.reference },
      data: { status: 'REFUNDED' },
    });
    return NextResponse.json({ received: true });
  }

  if (event.event === 'charge.dispute.create') {
    // A dispute (chargeback) needs to be visible to admins even before it resolves.
    await prisma.order.updateMany({
      where: { reference: event.data.reference },
      data: { status: 'CHARGEBACK' },
    });
    return NextResponse.json({ received: true });
  }

  if (event.event === 'charge.failed') {
    // Surface definitive failures on the intent instead of leaving it PENDING
    // forever when the customer never returns to the completion page.
    const changed = await prisma.checkoutIntent.updateMany({
      where: { reference: event.data.reference, status: 'PENDING' },
      data: { status: 'FAILED' },
    });
    const intent = await prisma.checkoutIntent.findUnique({ where: { reference: event.data.reference } });
    if (intent && changed.count === 1) {
      await sendTransactionalEmail('payment-failure', {
        reference: intent.reference,
        customerName: intent.email,
        email: intent.email,
        amount: intent.amount,
        currency: intent.currency,
        status: 'FAILED',
      });
    }
    return NextResponse.json({ received: true });
  }

  if (event.event !== 'charge.success' || event.data.status !== 'success') {
    return NextResponse.json({ received: true });
  }

  try {
    await recordConfirmedOrder(
      {
        reference: event.data.reference,
        amountMinor: event.data.amount,
        currency: event.data.currency,
      },
    );
  } catch (error) {
    console.error('Paystack order recording failed:', error);
    return NextResponse.json({ error: 'Order could not be recorded' }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
