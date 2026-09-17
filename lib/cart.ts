import { prisma } from '@/lib/prisma';

export const CART_COOKIE = 'portland-cart';
export const MAX_CART_ITEMS = 50;
export const MAX_CART_QUANTITY = 999;
export const MAX_CART_COOKIE_BYTES = 3500;

export type CartCookieItem = {
  productId: string;
  quantity: number;
};

export type CartItem = CartCookieItem & {
  productModel: 'Product';
  name: string;
  price: number;
  image?: string;
};

export type CartResolution = {
  cart: CartItem[];
  malformed: boolean;
  legacy: boolean;
  unavailableProductIds: string[];
  overStockProductIds: string[];
};

export function serializeCart(items: CartCookieItem[]) {
  const value = JSON.stringify(items);
  if (Buffer.byteLength(value, 'utf8') > MAX_CART_COOKIE_BYTES) {
    throw new Error('Your cart is too large. Remove an item before continuing.');
  }
  return value;
}

export function parseCartCookie(rawCart: string | undefined): {
  items: CartCookieItem[];
  malformed: boolean;
  legacy: boolean;
} {
  if (!rawCart) {
    return { items: [], malformed: false, legacy: false };
  }

  if (Buffer.byteLength(rawCart, 'utf8') > MAX_CART_COOKIE_BYTES) {
    return { items: [], malformed: true, legacy: false };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawCart);
  } catch {
    return { items: [], malformed: true, legacy: false };
  }

  if (!Array.isArray(parsed) || parsed.length > MAX_CART_ITEMS) {
    return { items: [], malformed: true, legacy: false };
  }

  const items: CartCookieItem[] = [];
  let legacy = false;
  for (const value of parsed) {
    if (!value || typeof value !== 'object') {
      return { items: [], malformed: true, legacy };
    }

    const item = value as Record<string, unknown>;
    const productId = String(item.productId ?? '');
    const quantity = item.quantity;
    if (
      !/^\d+$/.test(productId) ||
      Number(productId) < 1 ||
      typeof quantity !== 'number' ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > MAX_CART_QUANTITY
    ) {
      return { items: [], malformed: true, legacy };
    }

    if ('price' in item || 'name' in item || 'image' in item || 'productModel' in item) {
      legacy = true;
    }

    const existing = items.find((candidate) => candidate.productId === productId);
    if (existing) {
      existing.quantity += quantity;
      if (existing.quantity > MAX_CART_QUANTITY) {
        return { items: [], malformed: true, legacy };
      }
    } else {
      items.push({ productId, quantity });
    }
  }

  return { items, malformed: false, legacy };
}

export async function resolveCart(rawCart: string | undefined): Promise<CartResolution> {
  const parsed = parseCartCookie(rawCart);
  if (parsed.malformed || parsed.items.length === 0) {
    return {
      ...parsed,
      cart: [],
      unavailableProductIds: [],
      overStockProductIds: [],
    };
  }

  const products = await prisma.product.findMany({
    where: { id: { in: parsed.items.map((item) => Number(item.productId)) } },
  });
  const productsById = new Map(products.map((product) => [String(product.id), product]));
  const unavailableProductIds: string[] = [];
  const overStockProductIds: string[] = [];
  const cart: CartItem[] = [];

  for (const item of parsed.items) {
    const product = productsById.get(item.productId);
    if (!product) {
      unavailableProductIds.push(item.productId);
      continue;
    }
    if ((product.current_stock ?? 0) < item.quantity) {
      overStockProductIds.push(item.productId);
    }
    cart.push({
      productId: item.productId,
      productModel: 'Product',
      name: product.item_description || product.code,
      price: product.price ?? 0,
      image: product.Image_URL ?? undefined,
      quantity: item.quantity,
    });
  }

  return {
    ...parsed,
    cart,
    unavailableProductIds,
    overStockProductIds,
  };
}

export function getCookieItems(cart: CartItem[]): CartCookieItem[] {
  return cart.map(({ productId, quantity }) => ({ productId, quantity }));
}