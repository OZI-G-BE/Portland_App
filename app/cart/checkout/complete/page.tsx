import Link from 'next/link';
import { verifyPaystackTransaction } from '@/lib/paystack';
import { prisma } from '@/lib/prisma';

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
  let isPending = true;

  try {
    const result = await verifyPaystackTransaction(reference);
    const verifiedPayment = result.data;
    const isSuccessful =
      result.status && verifiedPayment?.status === 'success';

    if (isSuccessful) {
      if (!verifiedPayment) {
        throw new Error('Paystack payment details are missing');
      }

      title = 'Payment successful';
      message =
        'Your payment was confirmed by Paystack. Your order is being processed.';
      isPending = false;
    } else {
      const paymentStatus = verifiedPayment?.status?.toLowerCase();
      const paymentFailed = paymentStatus === 'failed' || paymentStatus === 'declined' || paymentStatus === 'abandoned';
      const paymentPending = paymentStatus === 'pending' || paymentStatus === 'ongoing' || paymentStatus === 'processing';

      if (paymentPending) {
        title = 'Payment still processing';
        message = 'Paystack has not confirmed this payment yet. Refresh this page in a moment to check again.';
        isPending = true;
      } else {
        title = paymentFailed ? 'Payment failed to process' : 'Payment not completed';
        message =
          result.data?.gateway_response ||
          result.message ||
          'The payment was not successful.';
        isPending = false;

        if (paymentFailed) {
          // Mark the intent terminal so it stops showing as an open/pending
          // checkout once Paystack has definitively rejected or timed it out.
          await prisma.checkoutIntent.updateMany({
            where: { reference, status: 'PENDING' },
            data: { status: paymentStatus === 'abandoned' ? 'ABANDONED' : 'FAILED' },
          });
        }
      }
    }
  } catch (error) {
    console.error('Paystack verification failed:', error);
  }

  return <PaymentResult title={title} message={message} reference={isPending ? reference : undefined} />;
}

function PaymentResult({ title, message, reference }: { title: string; message: string; reference?: string }) {
  return (
    <main className="mx-auto max-w-2xl p-8 text-center text-slate-900 dark:text-slate-100">
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="mt-4 text-slate-600 dark:text-slate-300">{message}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {reference ? (
          <Link
            href={`/cart/checkout/complete?reference=${encodeURIComponent(reference)}`}
            className="rounded-lg bg-emerald-600 px-6 py-3 font-semibold text-white"
          >
            Check again
          </Link>
        ) : null}
        <Link href="/orders" className="rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white">
          View Orders
        </Link>
        <Link href="/" className="rounded-lg border border-slate-400 px-6 py-3 font-semibold text-slate-900 dark:border-slate-500 dark:text-white">
          Return to store
        </Link>
      </div>
    </main>
  );
}
