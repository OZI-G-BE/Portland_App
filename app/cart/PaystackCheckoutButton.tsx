'use client';

import { useState } from 'react';
import type { CartItem } from '@/app/actions/cart';

export default function PaystackCheckoutButton({
  cart,
  currency,
  subtotal,
  customerEmail,
  addresses,
}: {
  cart: CartItem[];
  currency: string;
  subtotal: number;
  customerEmail: string | null;
  addresses: string[];
}) {
  const [email, setEmail] = useState(customerEmail || '');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [savedAddresses, setSavedAddresses] = useState(addresses);
  const [selectedAddress, setSelectedAddress] = useState(addresses[0] || '');
  const [newAddress, setNewAddress] = useState('');
  const [isAddingAddress, setIsAddingAddress] = useState(false);

  // The selected address is sent to the server, which verifies it belongs to
  // the signed-in user before creating the checkout intent.
  async function handlePaystack() {
    setError('');

    if (!selectedAddress) {
      setError('Select or add a delivery address before continuing.');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch('/api/paystack/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, address: selectedAddress }),
      });

      const result = (await response.json()) as {
        authorizationUrl?: string;
        redirectUrl?: string;
        reference?: string;
        error?: string;
      };

      if (!response.ok || (!result.authorizationUrl && !result.redirectUrl)) {
        throw new Error(result.error || 'Unable to start payment.');
      }

      window.location.assign(result.authorizationUrl || result.redirectUrl!);
    } catch (paymentError) {
      setError(
        paymentError instanceof Error
          ? paymentError.message
          : 'Unable to start payment. Please try again.',
      );
      setIsLoading(false);
    }
  }

  async function handleAddAddress() {
    // Save through the authenticated API, then select the returned canonical
    // value so the next payment uses the address just added.
    const address = newAddress.trim();
    if (!address) {
      setError('Enter an address before saving it.');
      return;
    }

    setError('');
    setIsAddingAddress(true);

    try {
      const response = await fetch('/api/account/addresses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address }),
      });
      const result = (await response.json()) as { address?: string; message?: string };

      if (!response.ok || !result.address) {
        throw new Error(result.message || 'Unable to save this address.');
      }

      setSavedAddresses((current) =>
        current.includes(result.address!) ? current : [...current, result.address!],
      );
      setSelectedAddress(result.address);
      setNewAddress('');
    } catch (addressError) {
      setError(
        addressError instanceof Error
          ? addressError.message
          : 'Unable to save this address.',
      );
    } finally {
      setIsAddingAddress(false);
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
        <label htmlFor="delivery-address" className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200">
          Delivery address
        </label>
        {savedAddresses.length > 0 ? (
          <select
            id="delivery-address"
            aria-label="Delivery address"
            value={selectedAddress}
            onChange={(event) => setSelectedAddress(event.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
          >
            <option value="">Select an address</option>
            {savedAddresses.map((address) => (
              <option key={address} value={address}>{address}</option>
            ))}
          </select>
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400">No saved addresses yet.</p>
        )}
        <div className="mt-3 flex gap-2">
          <input
            id="new-delivery-address"
            aria-label="New delivery address"
            type="text"
            value={newAddress}
            onChange={(event) => setNewAddress(event.target.value)}
            placeholder="Add a new delivery address"
            className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
          />
          <button
            type="button"
            onClick={handleAddAddress}
            disabled={isAddingAddress}
            className="rounded-lg border border-cyan-600 px-3 py-2 text-sm font-semibold text-cyan-700 hover:bg-cyan-50 disabled:opacity-60 dark:text-cyan-300 dark:hover:bg-cyan-950/40"
          >
            {isAddingAddress ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>

      <div>
        <label htmlFor="receipt-email" className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200">
          Email for receipt
        </label>
        <input
          id="receipt-email"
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

      <p role="status" aria-live="polite" className="sr-only">{isLoading ? 'Starting payment.' : isAddingAddress ? 'Saving address.' : ''}</p>
      {error ? <p role="alert" aria-live="assertive" className="text-sm text-red-600 dark:text-red-400">{error}</p> : null}
    </div>
  );
}
