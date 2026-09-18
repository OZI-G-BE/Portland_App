import { NextResponse } from 'next/server';
import { getApiUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { parseAddresses, serializeAddressEntry } from '@/lib/address-compat';
import { sameOriginOrError } from '@/lib/security';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const originError = sameOriginOrError(request);
  if (originError) {
    return originError;
  }

  const session = await getApiUser();
  if (!session) {
    return NextResponse.json({ error: 'You must be signed in.' }, { status: 401 });
  }

  const { id } = await params;
  const index = Number(id);
  if (!Number.isInteger(index) || index < 0) {
    return NextResponse.json({ error: 'Invalid address index.' }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { email: session.email },
    select: { address: true },
  });

  const entries = parseAddresses(user?.address ?? []);
  if (!entries[index]) {
    return NextResponse.json({ error: 'Address not found.' }, { status: 404 });
  }

  const body = await request.json().catch(() => ({}));
  const shouldDefault = body.isDefault === true;

  const nextEntries = entries.map((entry, currentIndex) => ({
    ...entry,
    isDefault: shouldDefault ? currentIndex === index : false,
  }));

  await prisma.user.update({
    where: { email: session.email },
    data: {
      address: nextEntries.map((entry) => serializeAddressEntry(entry)),
    },
  });

  return NextResponse.json({ address: nextEntries[index] });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getApiUser();
  if (!session) {
    return NextResponse.json({ error: 'You must be signed in.' }, { status: 401 });
  }

  const { id } = await params;
  const index = Number(id);
  if (!Number.isInteger(index) || index < 0) {
    return NextResponse.json({ error: 'Invalid address index.' }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { email: session.email },
    select: { address: true },
  });

  const entries = parseAddresses(user?.address ?? []);
  if (!entries[index]) {
    return NextResponse.json({ error: 'Address not found.' }, { status: 404 });
  }

  const nextEntries = entries.filter((_, currentIndex) => currentIndex !== index);
  if (nextEntries.length > 0 && entries[index]?.isDefault) {
    nextEntries[0].isDefault = true;
  }

  await prisma.user.update({
    where: { email: session.email },
    data: {
      address: nextEntries.map((entry) => serializeAddressEntry(entry)),
    },
  });

  return NextResponse.json({ success: true });
}
