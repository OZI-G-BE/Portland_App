import { cookies } from 'next/headers';
import type { CartItem } from '@/app/actions/cart';
import Image from 'next/image';
import PrintInvoice from '@/components/printInvoice/page';
import PaymentButton from './PaymentButton';
import { getPaystackCurrency } from '@/lib/paystack';

export default async function CheckoutPage() {
  const cookieStore = await cookies();
  const rawCart = cookieStore.get('portland-cart')?.value;

  let cart: CartItem[] = [];

  try {
    cart = rawCart ? JSON.parse(rawCart) : [];
  } catch {
    cart = [];
  }

  const subtotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  const currency = getPaystackCurrency();
  const formatAmount = (amount: number) =>
    new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency,
    }).format(amount);

  return (
    <main className="invoice-print-area mx-auto max-w-4xl bg-white p-8 text-slate-900">
      <Image src="/portland_light_logo.jpeg" 
              alt="Portland_Logo" 
              width={150} 
              height={40}  />
      <div className="mb-8 flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold">Invoice</h1>
          <p className="mt-2 text-sm text-slate-500">
            Invoice date: {new Date().toLocaleDateString()}
          </p>
        </div>
        <PrintInvoice cart={cart} subtotal={subtotal} />
      </div>

      {cart.length === 0 ? (
        <p>Your cart is empty.</p>
      ) : (
        <>
          <div className="divide-y divide-slate-200 border-y border-slate-200">
            {cart.map((item) => (
              <div
                key={item.productId}
                className="flex items-center gap-4 py-4"
              >
                {item.image ? (
                  <Image
                    src={item.image}
                    alt={item.name}
                    width={80}
                    height={80}
                    unoptimized
                    className="h-20 w-20 rounded-md object-cover"
                  />
                ) : (
                  <div className="h-20 w-20 rounded-md bg-slate-100" />
                )}

                <div className="flex-1">
                  <h2 className="font-semibold">{item.name}</h2>
                  <p className="text-sm text-slate-500">
                    {formatAmount(item.price)} × {item.quantity}
                  </p>
                </div>

                <p className="font-semibold">
                  {formatAmount(item.price * item.quantity)}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8 ml-auto max-w-xs space-y-2">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatAmount(subtotal)}</span>
            </div>

            <div className="flex justify-between border-t border-slate-200 pt-3 text-xl font-bold">
              <span>Total</span>
              <span>{formatAmount(subtotal)}</span>
            </div>
          </div>
          <PaymentButton currency={currency} />
        </>
      )}
    </main>
  );
}