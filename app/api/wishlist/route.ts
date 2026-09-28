import { NextResponse } from 'next/server';
import { getApiUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sameOriginOrError } from '@/lib/security';

async function findUser(email: string) {
  return prisma.user.findUnique({ where: { email }, select: { id: true } });
}

export async function GET() {
  const session = await getApiUser();
  if (!session) return NextResponse.json({ error: 'You must be signed in.' }, { status: 401 });

  const user = await findUser(session.email);
  if (!user) return NextResponse.json({ error: 'Account not found.' }, { status: 404 });

  const items = await prisma.wishlistItem.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
    select: { productId: true },
  });

  return NextResponse.json({ productIds: items.map((item) => item.productId) });
}

export async function POST(request: Request) {
  const originError = sameOriginOrError(request);
  if (originError) return originError;

  const session = await getApiUser();
  if (!session) return NextResponse.json({ error: 'You must be signed in.' }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const productId = Number(body.productId);
  if (!Number.isInteger(productId) || productId < 1) {
    return NextResponse.json({ error: 'A valid product is required.' }, { status: 400 });
  }

  const user = await findUser(session.email);
  const product = await prisma.product.findUnique({ where: { id: productId }, select: { id: true } });
  if (!user || !product) return NextResponse.json({ error: 'Product not found.' }, { status: 404 });

  const existing = await prisma.wishlistItem.findUnique({
    where: { userId_productId: { userId: user.id, productId } },
  });

  if (existing) {
    await prisma.wishlistItem.delete({ where: { id: existing.id } });
    return NextResponse.json({ saved: false });
  }

  await prisma.wishlistItem.create({ data: { userId: user.id, productId } });
  return NextResponse.json({ saved: true });
}