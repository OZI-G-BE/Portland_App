import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';

export async function POST(request: Request) {
  const cookieStore = await cookies();

  cookieStore.delete('portland-cart');

  revalidatePath('/cart');
  revalidatePath('/cart/checkout');

  return NextResponse.redirect(new URL('/cart', request.url));
}