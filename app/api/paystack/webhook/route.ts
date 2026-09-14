import { NextResponse } from 'next/server';
import { recordConfirmedOrder } from '@/lib/orders';
import {
  isValidPaystackSignature,
  getPaystackAmountMultiplier,
  parseCart,
  type PaystackWebhookEvent,
} from '@/lib/paystack';

export async function POST(request: Request) {
  const payload = await request.text();
  const signature = request.headers.get('x-paystack-signature');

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
  if (typeof email !== 'string' || !Array.isArray(metadata?.cart)) {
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
      parseCart(JSON.stringify(metadata.cart)),
    );
  } catch (error) {
    console.error('Paystack order recording failed:', error);
    return NextResponse.json({ error: 'Order could not be recorded' }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
