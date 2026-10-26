import Link from 'next/link';
import Image from 'next/image';
import { cookies } from 'next/headers';
import { getPaystackCurrency } from '@/lib/paystack';
import { resolveCart } from '@/lib/cart';
import CartItemControls from '@/app/cart/CartItemControls';
import ClearCartButton from '@/app/cart/ClearCartButton';

export default async function CartPage() {
  const cookieStore = await cookies();
  const rawCart = cookieStore.get('portland-cart')?.value;
  const resolved = await resolveCart(rawCart);
  const cart = resolved.cart;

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
    <main className="mx-auto max-w-5xl p-6 text-slate-900 dark:text-slate-100">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-cyan-700 dark:text-cyan-300">
              Order request
            </p>
            <h1 className="mt-2 text-3xl font-bold">Your request</h1>
          </div>

          {cart.length > 0 ? <ClearCartButton /> : null}
        </div>

        {cart.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center dark:border-zinc-700 dark:bg-zinc-800/60">
            {resolved.malformed ? (
              <p className="mb-4 text-sm text-red-600" role="alert">
                Your cart data could not be read. Please add your products again.
              </p>
            ) : null}
            {resolved.unavailableProductIds.length > 0 ? (
              <p className="mb-4 text-sm text-amber-700" role="alert">
                The products in this cart are no longer available.
              </p>
            ) : null}
            <p className="text-lg font-medium">Your cart is empty.</p>
            <Link href="/" className="mt-4 inline-block rounded-lg bg-cyan-600 px-4 py-2 font-semibold text-white hover:bg-cyan-700">
              Continue shopping
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1.5fr_0.9fr]">
            <div className="space-y-4">
              {resolved.malformed ? (
                <p className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700" role="alert">
                  Your cart data could not be read. Please add your products again.
                </p>
              ) : null}
              {resolved.unavailableProductIds.length > 0 ? (
                <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800" role="alert">
                  Some products are no longer available and were excluded from your request.
                </p>
              ) : null}
              {resolved.overStockProductIds.length > 0 ? (
                <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800" role="alert">
                  One or more quantities exceed current stock. Reduce them before submitting your request.
                </p>
              ) : null}
              {cart.map((item) => (
                <div
                  key={item.productId}
                  className="flex gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-zinc-700 dark:bg-zinc-800"
                >
                  {item.image ? (
                    <Image
                      src={item.image}
                      alt={item.name}
                      width={96}
                      height={96}
                      unoptimized
                      className="h-24 w-24 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="h-24 w-24 rounded-lg bg-slate-200 dark:bg-zinc-700" />
                  )}

                  <div className="flex-1">
                    <h2 className="text-lg font-semibold">{item.name}</h2>
                    <CartItemControls productId={item.productId} quantity={item.quantity} />
                    <p className="mt-3 font-semibold">
                      {formatAmount(item.price * item.quantity)}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <aside className="rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-zinc-700 dark:bg-zinc-800">
              <h2 className="text-xl font-bold">Summary</h2>

              <div className="mt-5 space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-300">Estimated subtotal</span>
                  <span>{formatAmount(subtotal)}</span>
                </div>
              </div>

              <div className="mt-6 border-t border-slate-200 pt-4 dark:border-zinc-700">
                <div className="flex items-center justify-between text-lg font-bold">
                  <span>Estimated total</span>
                  <span>{formatAmount(subtotal)}</span>
                </div>
              </div>

              <Link
                href="/cart/request-order"
                className="mt-6 block w-full rounded-lg bg-cyan-600 px-4 py-3 text-center font-semibold text-white transition hover:bg-cyan-700"
              >
                Continue to request
              </Link>
              <p className="mt-3 text-center text-xs text-slate-500 dark:text-slate-400">
                No payment is taken when you submit a request. We’ll confirm availability and final costs with you.
              </p>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}