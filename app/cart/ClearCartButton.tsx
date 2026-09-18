'use client';

import { clearCart } from '@/app/actions/cart';

export default function ClearCartButton() {
  function confirmClear(event: React.FormEvent<HTMLFormElement>) {
    if (!window.confirm('Remove every item from your cart?')) {
      event.preventDefault();
    }
  }

  return (
    <form action={clearCart} onSubmit={confirmClear}>
      <button
        type="submit"
        className="rounded-lg border border-red-500 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-500/10"
      >
        Clear cart
      </button>
    </form>
  );
}