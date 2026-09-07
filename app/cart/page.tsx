import Link from 'next/link';
import { cookies } from 'next/headers';
import { clearCart } from '@/app/actions/cart';
import type { CartItem } from '@/app/actions/cart';

export default async function CartPage() {
  const cookieStore = await cookies();
  const rawCart = cookieStore.get('portland-cart')?.value;

  let cart: CartItem[] = [];

  try {
    cart = rawCart ? JSON.parse(rawCart) : [];
  } catch {
    cart = [];
  }

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );

  return (
    <main className="mx-auto max-w-4xl p-6 text-slate-100">
      <h1 className="mb-8 text-3xl font-bold">Shopping Cart</h1>

      {cart.length === 0 ? (
        <p>Your cart is empty.</p>
      ) : (
        <>
          <div className="space-y-4">
            {cart.map((item) => (
              <div
                key={item.productId}
                className="flex gap-4 rounded-lg border border-slate-700 p-4"
              >
                {item.image ? (
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-24 w-24 rounded-md object-cover"
                  />
                ) : (
                  <div className="h-24 w-24 rounded-md bg-slate-800" />
                )}

                <div className="flex-1">
                  <h2 className="text-lg font-semibold">{item.name}</h2>
                  <p className="text-slate-400">
                    Quantity: {item.quantity}
                  </p>
                  <p className="mt-2 font-medium">
                    ${(item.price * item.quantity).toFixed(2)}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 flex items-center justify-between border-t border-slate-700 pt-6">
            <span className="text-xl font-semibold">
              Total: ${total.toFixed(2)}
            </span>

            <div className="flex gap-3">
              <form action={clearCart}>
                <button
                  type="submit"
                  className="rounded-lg border border-red-500 px-6 py-3 font-semibold text-red-400 hover:bg-red-500/10"
                >
                  Clear Cart
                </button>
              </form>

              <Link
                href="/cart/checkout"
                className="rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-700"
              >
                Checkout
              </Link>
            </div>
          </div>
        </>
      )}
    </main>
  );
}