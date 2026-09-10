import Link from 'next/link';
import { cookies } from 'next/headers';
import type { CartItem } from '@/app/actions/cart';

export default async function FloatingCheckoutButton() {
  const cookieStore = await cookies();
  const rawCart = cookieStore.get('portland-cart')?.value;

  let cart: CartItem[] = [];

  try {
    cart = rawCart ? JSON.parse(rawCart) : [];
  } catch {
    cart = [];
  }

  if (cart.length === 0) {
    return null;
  }

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );

  return (
    <Link
      href="/cart/checkout"
      className="fixed bottom-6 right-6 z-50 rounded-full bg-indigo-600 px-6 py-3 font-semibold text-white shadow-lg transition hover:bg-indigo-700"
      aria-label="Go to checkout"
    >
      Go to Checkout · ${total.toFixed(2)}
    </Link>
  );
}