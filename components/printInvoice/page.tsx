'use client';

import type { CartItem } from '@/app/actions/cart';
  
export default function PrintInvoice({ cart, subtotal }: { cart: CartItem[]; subtotal: number }) {
  return (
<div>
  <span className="sr-only">{cart.length} items, subtotal {subtotal}</span>
        

        <button
          type="button"
          onClick={() => window.print()}
          className="rounded-lg bg-slate-900 px-4 py-2 text-white print:hidden"
        >
          Print Invoice
        </button>
      </div>
    )}