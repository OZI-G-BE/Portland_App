'use client';
  
export default function PrintInvoice({ cart, subtotal }: { cart: any[]; subtotal: number }) {
  return (
<div>
        

        <button
          type="button"
          onClick={() => window.print()}
          className="rounded-lg bg-slate-900 px-4 py-2 text-white print:hidden"
        >
          Print Invoice
        </button>
      </div>
    )}