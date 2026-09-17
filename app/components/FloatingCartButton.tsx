import Link from 'next/link';
import { cookies } from 'next/headers';
import { CART_COOKIE, parseCartCookie } from '@/lib/cart';

export default async function FloatingCartButton() {
  const cookieStore = await cookies();
  const parsed = parseCartCookie(cookieStore.get(CART_COOKIE)?.value);
  const cart = parsed.items;

  if (cart.length === 0) return null;

  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <Link
      href="/cart"
      className="fixed bottom-6 right-6 z-50 rounded-full bg-indigo-600 px-6 py-3 font-semibold text-white shadow-lg transition hover:bg-indigo-700"
      aria-label="Go to cart"
    >
      Go to Cart ({itemCount})
    </Link>
  );
}