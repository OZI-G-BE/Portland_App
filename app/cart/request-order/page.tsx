import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getPaystackCurrency } from '@/lib/paystack';
import { requireUser } from '@/lib/auth';
import { CART_COOKIE, resolveCart } from '@/lib/cart';
import { prisma } from '@/lib/prisma';
import { RequestOrderForm } from './RequestOrderForm';

export default async function RequestOrderPage() {
  const session = await requireUser();
  const [cookieStore, user] = await Promise.all([
    cookies(),
    prisma.user.findUnique({
      where: { email: session.email },
      select: { name: true, phone: true, address: true },
    }),
  ]);

  if (!user) {
    redirect('/login');
  }

  const resolved = await resolveCart(cookieStore.get(CART_COOKIE)?.value);
  const canSubmit = resolved.cart.length > 0
    && !resolved.malformed
    && resolved.unavailableProductIds.length === 0
    && resolved.overStockProductIds.length === 0;
  const currency = getPaystackCurrency();
  const formatAmount = (amount: number) =>
    new Intl.NumberFormat('en-NG', { style: 'currency', currency }).format(amount);
  const estimatedTotal = resolved.cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 text-slate-900 dark:text-slate-100">
      <Link href="/cart" className="text-sm font-semibold text-cyan-700 hover:underline dark:text-cyan-300">
        Back to request list
      </Link>
      <div className="mt-5">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-cyan-700 dark:text-cyan-300">
          Request order
        </p>
        <h1 className="mt-2 text-3xl font-bold">Submit your request</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
          No payment is collected now. We’ll contact you to confirm availability, delivery, and the final price.
        </p>
      </div>

      {resolved.malformed ? (
        <p role="alert" className="mt-6 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-700">
          Your request list could not be read. Return to your cart and add the products again.
        </p>
      ) : null}
      {resolved.unavailableProductIds.length > 0 ? (
        <p role="alert" className="mt-6 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800">
          Some products are no longer available. Update your request list before submitting.
        </p>
      ) : null}
      {resolved.overStockProductIds.length > 0 ? (
        <p role="alert" className="mt-6 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800">
          One or more requested quantities exceed current stock. Adjust them in your cart before submitting.
        </p>
      ) : null}

      {resolved.cart.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-zinc-700 dark:bg-zinc-900">
          <p className="text-lg font-medium">Your request list is empty.</p>
          <Link href="/" className="mt-4 inline-block rounded-lg bg-cyan-600 px-4 py-2 font-semibold text-white hover:bg-cyan-700">
            Browse products
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_0.9fr]">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
            <h2 className="text-xl font-bold">Requested products</h2>
            <ul className="mt-4 divide-y divide-slate-100 dark:divide-zinc-800">
              {resolved.cart.map((item) => (
                <li key={item.productId} className="flex justify-between gap-4 py-3 text-sm">
                  <span>{item.name} <span className="text-slate-500">× {item.quantity}</span></span>
                  <span className="whitespace-nowrap font-medium">{formatAmount(item.price * item.quantity)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex justify-between border-t border-slate-200 pt-4 font-bold dark:border-zinc-700">
              <span>Estimated total</span>
              <span>{formatAmount(estimatedTotal)}</span>
            </div>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Delivery charges and final pricing will be confirmed by our team.
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
            <h2 className="text-xl font-bold">Your contact and delivery details</h2>
            {canSubmit ? (
              <RequestOrderForm
                defaultName={user.name}
                email={session.email}
                defaultPhone={user.phone ?? ''}
                defaultAddress={user.address[0] ?? ''}
              />
            ) : (
              <Link href="/cart" className="mt-5 inline-block rounded-lg bg-cyan-600 px-4 py-2 font-semibold text-white hover:bg-cyan-700">
                Update request list
              </Link>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
