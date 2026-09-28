import type { CartItem } from '@/app/actions/cart';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { toPaystackMinorUnits } from '@/lib/money';
import { withRetry } from '@/lib/retry';

const PAYSTACK_API_URL = 'https://api.paystack.co';

export interface PaystackTransaction {
  status: boolean;
  message: string;
  data?: {
    authorization_url: string;
    access_code: string;
    reference: string;
  };
}

export interface PaystackVerification {
  status: boolean;
  message: string;
  data?: {
    status: string;
    reference: string;
    amount: number;
    currency: string;
    gateway_response: string;
    metadata?: {
      customer_email?: string;
      delivery_address?: string;
      cart?: unknown;
    };
  };
}

export interface PaystackWebhookEvent {
  event: string;
  data: {
    reference: string;
    status: string;
    amount: number;
    currency: string;
    customer?: { email?: string };
    metadata?: {
      customer_email?: string;
      delivery_address?: string;
      cart?: unknown;
    };
  };
}

export function getPaystackCurrency() {
  return process.env.PAYSTACK_CURRENCY || 'NGN';
}

export function parseCart(rawCart: string | undefined): CartItem[] {
  // This validates the shape of legacy/fallback cart data; it does not make
  // client-provided prices authoritative for payment.
  if (!rawCart) {
    return [];
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawCart);
  } catch {
    throw new Error('The cart could not be read. Please rebuild your cart.');
  }

  if (!Array.isArray(parsed)) {
    throw new Error('The cart is invalid. Please rebuild your cart.');
  }

  const cart = parsed.filter(isCartItem);
  if (cart.length !== parsed.length) {
      throw new Error('The cart contains invalid items. Please rebuild your cart.');
  }

  return cart;
}

function isCartItem(value: unknown): value is CartItem {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const item = value as Record<string, unknown>;
  return (
    typeof item.productId === 'string' &&
    typeof item.productModel === 'string' &&
    item.productModel.trim().length > 0 &&
    typeof item.name === 'string' &&
    typeof item.price === 'number' &&
    Number.isFinite(item.price) &&
    item.price >= 0 &&
    typeof item.quantity === 'number' &&
    Number.isInteger(item.quantity) &&
    item.quantity >= 1
  );
}

export function calculateCartTotal(cart: CartItem[]) {
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  if (!Number.isSafeInteger(total) || total < 0) {
    throw new Error('Cart total must be a non-negative integer in naira.');
  }
  return total;
}

function getSecretKey() {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    throw new Error('PAYSTACK_SECRET_KEY is not configured');
  }
  return secretKey;
}

async function paystackRequest<T>(path: string, init: RequestInit): Promise<T> {
  return withRetry(async () => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15_000);

    try {
      const response = await fetch(`${PAYSTACK_API_URL}${path}`, {
        ...init,
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${getSecretKey()}`,
          'Content-Type': 'application/json',
          ...init.headers,
        },
        cache: 'no-store',
      });

      const body = (await response.json()) as T & { message?: string };

      if (!response.ok) {
        throw new Error(
          `Paystack request failed with status ${response.status}: ${
            body.message ?? 'Unknown Paystack error'
          }`,
        );
      }

      return body;
    } finally {
      clearTimeout(timeoutId);
    }
  }, {
    retries: 2,
    baseDelayMs: 250,
    shouldRetry: (error) => {
      const message = error instanceof Error ? error.message : String(error);
      return message.includes('abort') || message.includes('timeout') || message.includes('ECONNRESET') || message.includes('429');
    },
  });
}

export function initializePaystackTransaction(input: {
  email: string;
  amount: number;
  reference: string;
  callbackUrl: string;
  metadata: Record<string, unknown>;
}) {
  return paystackRequest<PaystackTransaction>('/transaction/initialize', {
    method: 'POST',
    body: JSON.stringify({
      email: input.email,
      amount: toPaystackMinorUnits(input.amount),
      currency: getPaystackCurrency(),
      reference: input.reference,
      callback_url: input.callbackUrl,
      metadata: input.metadata,
    }),
  });
}

export function verifyPaystackTransaction(reference: string) {
  return paystackRequest<PaystackVerification>(
    `/transaction/verify/${encodeURIComponent(reference)}`,
    { method: 'GET' },
  );
}

export function requestPaystackRefund(input: { reference: string; amount: number }) {
  return paystackRequest<{ status: boolean; message: string; data?: { id: number } }>(
    '/refund',
    {
      method: 'POST',
      body: JSON.stringify({
        transaction: input.reference,
        amount: toPaystackMinorUnits(input.amount),
      }),
    },
  );
}

export function isValidPaystackSignature(payload: string, signature: string) {
  const expected = createHmac('sha512', process.env.PAYSTACK_SECRET_KEY || '')
    .update(payload)
    .digest('hex');
  const expectedBuffer = Buffer.from(expected);
  const signatureBuffer = Buffer.from(signature);

  return (
    expectedBuffer.length === signatureBuffer.length &&
    timingSafeEqual(expectedBuffer, signatureBuffer)
  );
}
