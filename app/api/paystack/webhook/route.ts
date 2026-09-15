import { NextResponse } from 'next/server';
import { recordConfirmedOrder } from '@/lib/orders';
import {
  isValidPaystackSignature,
  getPaystackAmountMultiplier,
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

  if (event.event !== 'charge.success' || event.data.status !== 'success') {
    return NextResponse.json({ received: true });
  }

  const metadata = event.data.metadata;
  const email = metadata?.customer_email || event.data.customer?.email;
  if (typeof email !== 'string') {
    return NextResponse.json({ error: 'Payment metadata is incomplete' }, { status: 422 });
  }

  try {
    await recordConfirmedOrder(
      {
        reference: event.data.reference,
        amount: event.data.amount / getPaystackAmountMultiplier(),
        currency: event.data.currency,
        email,
        address: metadata?.delivery_address,
      },
    );
  } catch (error) {
    console.error('Paystack order recording failed:', error);
    return NextResponse.json({ error: 'Order could not be recorded' }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
