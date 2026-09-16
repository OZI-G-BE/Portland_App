'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';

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

  if (item.productModel !== 'Product') {
    throw new Error(`Unknown product model: ${item.productModel}`);
  }

  const productId = Number(item.productId);
  if (!Number.isInteger(productId) || productId < 1) {
    throw new Error('Invalid product ID');
  }

  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) {
    throw new Error('This product is no longer available.');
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

  // Cap the requested quantity at current stock so the cart cannot promise
  // more units than are actually available.
  const requestedQuantity = (existingItem?.quantity ?? 0) + item.quantity;
  if (requestedQuantity > (product.current_stock ?? 0)) {
    throw new Error(`Only ${product.current_stock ?? 0} unit(s) of ${product.item_description || product.code} are in stock.`);
  }

  if (existingItem) {
    existingItem.quantity = requestedQuantity;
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