import { NextResponse } from 'next/server';
import { getApiUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sameOriginOrError } from '@/lib/security';

export async function POST(request: Request) {
  const originError = sameOriginOrError(request);
  if (originError) {
    return originError;
  }

  const session = await getApiUser();
  if (!session) {
    return NextResponse.json({ error: 'You must be signed in.' }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const name = String(body.name ?? '').trim();
  const phone = String(body.phone ?? '').trim();

  if (!name) {
    return NextResponse.json({ error: 'A name is required.' }, { status: 400 });
  }

  const user = await prisma.user.update({
    where: { email: session.email },
    data: {
      name,
      phone: phone || null,
    },
    select: { id: true, name: true, phone: true, email: true },
  });

  await prisma.customer.upsert({
    where: { email: session.email },
    update: {
      name,
      phone: phone || null,
    },
    create: {
      email: user.email,
      name,
      phone: phone || null,
      userId: user.id,
      address: [],
    },
  });

  return NextResponse.json({ message: 'Profile updated successfully.' });
}
