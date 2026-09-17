'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import {
  CART_COOKIE,
  MAX_CART_ITEMS,
  MAX_CART_QUANTITY,
  parseCartCookie,
  serializeCart,
} from '@/lib/cart';

export type { CartItem } from '@/lib/cart';

type AddToCartInput = {
  productId: string;
  productModel: string;
  name: string;
  price: number;
  image?: string;
  quantity: number;
};

export async function addToCart(item: AddToCartInput) {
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

  const parsed = parseCartCookie(existing);
  if (parsed.malformed) {
    throw new Error('Your cart is invalid or too large. Please rebuild it.');
  }
  const cart = parsed.items;

  const existingItem = cart.find((cartItem) => cartItem.productId === item.productId);

  // Cap the requested quantity at current stock so the cart cannot promise
  // more units than are actually available.
  const requestedQuantity = (existingItem?.quantity ?? 0) + item.quantity;
  if (requestedQuantity > MAX_CART_QUANTITY || requestedQuantity > (product.current_stock ?? 0)) {
    throw new Error(`Only ${product.current_stock ?? 0} unit(s) of ${product.item_description || product.code} are in stock.`);
  }

  if (existingItem) {
    existingItem.quantity = requestedQuantity;
  } else {
    if (cart.length >= MAX_CART_ITEMS) {
      throw new Error(`Your cart can contain at most ${MAX_CART_ITEMS} different products.`);
    }
    cart.push({ productId: String(product.id), quantity: item.quantity });
  }

  cookieStore.set(CART_COOKIE, serializeCart(cart), {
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

export async function updateCartQuantity(formData: FormData) {
  const productId = String(formData.get('productId') ?? '');
  const quantity = Number(formData.get('quantity'));
  if (!/^\d+$/.test(productId) || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_CART_QUANTITY) {
    throw new Error('Invalid cart quantity.');
  }

  const product = await prisma.product.findUnique({ where: { id: Number(productId) } });
  if (!product) throw new Error('This product is no longer available.');
  if ((product.current_stock ?? 0) < quantity) {
    throw new Error(`Only ${product.current_stock ?? 0} unit(s) are available.`);
  }

  const cookieStore = await cookies();
  const parsed = parseCartCookie(cookieStore.get(CART_COOKIE)?.value);
  if (parsed.malformed) throw new Error('Your cart is invalid. Please rebuild it.');
  const item = parsed.items.find((candidate) => candidate.productId === productId);
  if (!item) throw new Error('This item is not in your cart.');
  item.quantity = quantity;
  cookieStore.set(CART_COOKIE, serializeCart(parsed.items), cookieOptions());
  revalidateCartPaths();
}

export async function removeFromCart(formData: FormData) {
  const productId = String(formData.get('productId') ?? '');
  if (!/^\d+$/.test(productId)) throw new Error('Invalid product.');

  const cookieStore = await cookies();
  const parsed = parseCartCookie(cookieStore.get(CART_COOKIE)?.value);
  if (parsed.malformed) throw new Error('Your cart is invalid. Please rebuild it.');
  const remaining = parsed.items.filter((item) => item.productId !== productId);
  cookieStore.set(CART_COOKIE, serializeCart(remaining), cookieOptions());
  revalidateCartPaths();
}

export async function clearCart(_formData: FormData): Promise<void> {
  void _formData;
  const cookieStore = await cookies();

  cookieStore.delete(CART_COOKIE);

  revalidateCartPaths();
  revalidatePath('/', 'layout');
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  };
}

function revalidateCartPaths() {
  revalidatePath('/cart');
  revalidatePath('/cart/checkout');
}