import Link from 'next/link';
import { clearCart } from '@/app/actions/cart';
import { parseCart, verifyPaystackTransaction } from '@/lib/paystack';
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
      const rawCart = metadata?.cart;
      if (typeof email !== 'string' || !Array.isArray(rawCart)) {
        throw new Error('Paystack payment metadata is incomplete');
      }

      const cart = parseCart(JSON.stringify(rawCart));
      await recordConfirmedOrder(
        {
          reference,
          amount: verifiedPayment.amount,
          currency: verifiedPayment.currency,
          email,
        },
        cart,
      );
      await clearCart();
      title = 'Payment successful';
      message =
        'Your payment was confirmed by Paystack. We will process your order shortly.';
    } else {
      title = 'Payment not completed';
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
      <Link href="/" className="mt-8 inline-block rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white">
        Return to store
      </Link>
    </main>
  );
}
