'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';

export interface CartItem {
  productId: string;
  productModel: string;
  name: string;
  price: number;
  image?: string;
  quantity: number;
}

const CART_COOKIE = 'portland-cart';

export async function addToCart(item: CartItem) {
  // The cookie is only a shopping-session transport. Checkout must re-read
  // products and prices from Prisma before any payment is initialized.
  if (
    !item.productId ||
    !item.productModel.trim() ||
    !item.name ||
    item.price < 0 ||
    item.quantity < 1
  ) {
    throw new Error('Invalid cart item');
  }

  const cookieStore = await cookies();
  const existing = cookieStore.get(CART_COOKIE)?.value;

  let cart: CartItem[] = [];

  if (existing) {
    try {
      const parsed = JSON.parse(existing);
      cart = Array.isArray(parsed) ? parsed : [];
    } catch {
      cart = [];
    }
  }

  const existingItem = cart.find(
    (cartItem) =>
      cartItem.productId === item.productId &&
      cartItem.productModel === item.productModel,
  );

  if (existingItem) {
    existingItem.quantity += item.quantity;
  } else {
    cart.push(item);
  }

  cookieStore.set(CART_COOKIE, JSON.stringify(cart), {
    // httpOnly prevents browser scripts from editing the cookie directly;
    // the checkout route still treats all cookie values as untrusted input.
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });

  revalidatePath('/cart');

  return { success: true };
}

export async function clearCart(_formData: FormData): Promise<void> {
  void _formData;
  const cookieStore = await cookies();

  cookieStore.delete(CART_COOKIE);

  revalidatePath('/cart');
  revalidatePath('/cart/checkout');
  revalidatePath('/', 'layout');

  // return { success: true };
}