import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { sameOriginOrError } from '@/lib/security';

export async function POST(request: Request) {
  const originError = sameOriginOrError(request);
  if (originError) return originError;
  const cookieStore = await cookies();

  cookieStore.delete('portland-cart');

  revalidatePath('/cart');
  revalidatePath('/cart/checkout');

  return NextResponse.redirect(new URL('/cart', request.url));
}