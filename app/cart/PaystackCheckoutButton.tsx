'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { CartItem } from '@/app/actions/cart';

export default function PaystackCheckoutButton({
  cart,
  currency,
  subtotal,
  customerEmail,
}: {
  cart: CartItem[];
  currency: string;
  subtotal: number;
  customerEmail: string | null;
}) {
  const router = useRouter();
  const [email, setEmail] = useState(customerEmail || '');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [paymentReference, setPaymentReference] = useState<string | null>(null);
  const [paymentState, setPaymentState] = useState<'pending' | 'success' | 'failed' | null>(null);

  useEffect(() => {
    if (!paymentReference || paymentState !== 'pending') {
      return;
    }

    const interval = window.setInterval(async () => {
      try {
        const response = await fetch(
          `/api/paystack/status?reference=${encodeURIComponent(paymentReference)}`,
          { cache: 'no-store' },
        );
        const result = (await response.json()) as {
          status?: 'success' | 'failed' | 'pending';
          message?: string;
        };

        if (result.status === 'success') {
          setPaymentState('success');
          setIsLoading(false);
          router.refresh();
        } else if (result.status === 'failed') {
          setPaymentState('failed');
          setIsLoading(false);
          setError(result.message || 'The payment was declined. Please try again.');
        }
      } catch {
        // Keep polling while the payment window is still processing.
      }
    }, 3000);

    return () => window.clearInterval(interval);
  }, [paymentReference, paymentState, router]);

  async function handlePaystack() {
    setError('');
    setIsLoading(true);
    setPaymentState(null);

    const paymentWindow = window.open(
      '',
      'portland_paystack_checkout',
      'popup=yes,width=520,height=720,resizable=yes,scrollbars=yes',
    );

    if (!paymentWindow) {
      setIsLoading(false);
      setError('Please allow pop-ups to open the Paystack payment window.');
      return;
    }

    try {
      const response = await fetch('/api/paystack/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const result = (await response.json()) as {
        authorizationUrl?: string;
        redirectUrl?: string;
        reference?: string;
        error?: string;
      };

      if (!response.ok || (!result.authorizationUrl && !result.redirectUrl)) {
        paymentWindow.close();
        throw new Error(result.error || 'Unable to start payment.');
      }

      if (result.redirectUrl) {
        paymentWindow.close();
        setPaymentState('success');
        setIsLoading(false);
        router.refresh();
        return;
      }

      if (!result.reference) {
        paymentWindow.close();
        throw new Error('Paystack did not return a transaction reference.');
      }

      paymentWindow.location.href = result.authorizationUrl!;
      setPaymentReference(result.reference);
      setPaymentState('pending');
    } catch (paymentError) {
      setError(
        paymentError instanceof Error
          ? paymentError.message
          : 'Unable to start payment. Please try again.',
      );
      paymentWindow.close();
      setIsLoading(false);
    }
  }

  if (!customerEmail) {
    return (
      <div className="mt-6 border-t border-slate-200 pt-4 dark:border-zinc-700">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Sign in to complete your purchase.
        </p>
        <a
          href="/login"
          className="mt-4 block w-full rounded-lg bg-cyan-600 px-4 py-3 text-center font-semibold text-white transition hover:bg-cyan-700"
        >
          Sign in to purchase
        </a>
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-4 border-t border-slate-200 pt-4 dark:border-zinc-700">
      <div>
        <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200">
          Email for receipt
        </label>
        <input
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none ring-0 focus:border-cyan-500 dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
        />
      </div>

      <button
        type="button"
        onClick={handlePaystack}
        disabled={isLoading || cart.length === 0 || subtotal < 0}
        className="w-full rounded-lg bg-indigo-600 px-4 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-400"
      >
        {isLoading
          ? 'Processing...'
          : subtotal === 0
            ? 'Complete free order'
            : `Pay ${currency} securely`}
      </button>

      {error ? <p className="text-sm text-red-500">{error}</p> : null}
      {paymentState === 'pending' ? (
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Complete payment in the Paystack window. This page will update automatically.
        </p>
      ) : null}
      {paymentState === 'success' ? (
        <p className="text-sm text-green-600 dark:text-green-400">
          Payment successful. Your order is being finalized.
        </p>
      ) : null}
    </div>
  );
}
