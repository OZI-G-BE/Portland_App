'use client';

import { useState, useTransition } from 'react';
import { removeFromCart, updateCartQuantity } from '@/app/actions/cart';

export default function CartItemControls({
  productId,
  quantity,
}: {
  productId: string;
  quantity: number;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');

  function update(quantity: number) {
    setError('');
    const formData = new FormData();
    formData.set('productId', productId);
    formData.set('quantity', String(quantity));
    startTransition(async () => {
      try {
        await updateCartQuantity(formData);
      } catch (actionError) {
        setError(actionError instanceof Error ? actionError.message : 'Unable to update this item.');
      }
    });
  }

  function remove() {
    setError('');
    const formData = new FormData();
    formData.set('productId', productId);
    startTransition(async () => {
      try {
        await removeFromCart(formData);
      } catch (actionError) {
        setError(actionError instanceof Error ? actionError.message : 'Unable to remove this item.');
      }
    });
  }

  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={`quantity-${productId}`} className="text-sm text-slate-500 dark:text-slate-400">
          Quantity
        </label>
        <input
          id={`quantity-${productId}`}
          type="number"
          min="1"
          max="999"
          defaultValue={quantity}
          disabled={isPending}
          onChange={(event) => update(Number(event.target.value))}
          className="w-20 rounded-lg border border-slate-300 bg-white px-2 py-1 text-center text-sm text-slate-900 dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
        />
        <button
          type="button"
          onClick={remove}
          disabled={isPending}
          className="rounded-lg border border-red-500 px-3 py-1 text-sm font-semibold text-red-600 hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? 'Updating...' : 'Remove'}
        </button>
      </div>
      <p className="sr-only" role="status" aria-live="polite">{isPending ? 'Updating cart.' : ''}</p>
      {error ? <p className="mt-2 text-sm text-red-600" role="alert" aria-live="assertive">{error}</p> : null}
    </div>
  );
}