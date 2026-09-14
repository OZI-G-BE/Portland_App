import Link from 'next/link';
import {
  getPaystackAmountMultiplier,
  parseCart,
  verifyPaystackTransaction,
} from '@/lib/paystack';
import { recordConfirmedOrder } from '@/lib/orders';

export default async function PaymentCompletePage({
  searchParams,
}: {
  searchParams: Promise<{ reference?: string; trxref?: string }>;
}) {
  const params = await searchParams;
  const reference = params.reference || params.trxref;

  if (!reference) {
    return <PaymentResult title="Payment could not be verified" message="No Paystack reference was provided." />;
  }

  let title = 'Payment verification is pending';
  let message =
    'We could not verify this payment yet. Please contact us with your Paystack reference.';

  try {
    const result = await verifyPaystackTransaction(reference);
    const verifiedPayment = result.data;
    const isSuccessful =
      result.status && verifiedPayment?.status === 'success';

    if (isSuccessful) {
      if (!verifiedPayment) {
        throw new Error('Paystack payment details are missing');
      }
      const metadata = verifiedPayment.metadata;
      const email = metadata?.customer_email;
      const address = metadata?.delivery_address;
      const rawCart = metadata?.cart;
      if (typeof email !== 'string' || !Array.isArray(rawCart)) {
        throw new Error('Paystack payment metadata is incomplete');
      }

      const cart = parseCart(JSON.stringify(rawCart));
      await recordConfirmedOrder(
        {
          reference,
          amount: verifiedPayment.amount / getPaystackAmountMultiplier(),
          currency: verifiedPayment.currency,
          email,
          address,
        },
        cart,
      );

      title = 'Payment successful';
      message =
        'Your payment was confirmed by Paystack. We will process your order shortly.';
    } else {
      const paymentStatus = verifiedPayment?.status?.toLowerCase();
      const paymentFailed = paymentStatus === 'failed' || paymentStatus === 'declined';
      title = paymentFailed ? 'Payment failed to process' : 'Payment not completed';
      message =
        result.data?.gateway_response ||
        result.message ||
        'The payment was not successful.';
    }
  } catch (error) {
    console.error('Paystack verification failed:', error);
  }

  return <PaymentResult title={title} message={message} />;
}

function PaymentResult({ title, message }: { title: string; message: string }) {
  return (
    <main className="mx-auto max-w-2xl p-8 text-center text-slate-100">
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="mt-4 text-slate-300">{message}</p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/cart" className="rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white">
          Try again
        </Link>
        <Link href="/" className="rounded-lg border border-slate-500 px-6 py-3 font-semibold text-white">
          Return to store
        </Link>
      </div>
    </main>
  );
}
