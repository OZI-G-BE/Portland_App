import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ message: "You must be signed in." }, { status: 401 });
  }

  // Resolve addresses by the signed-in session, never by an email supplied by
  // the browser, to prevent cross-account address reads or writes.
  const user = await prisma.user.findUnique({
    where: { email: session.email },
    select: { address: true },
  });

  return NextResponse.json({ addresses: user?.address ?? [] });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ message: "You must be signed in." }, { status: 401 });
  }

  const body = await request.json();
  const address = typeof body.address === "string" ? body.address.trim() : "";
  if (!address) {
    return NextResponse.json({ message: "An address is required." }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { email: session.email },
    select: { address: true },
  });
  const addresses = user?.address ?? [];

  if (!addresses.includes(address)) {
    await prisma.user.update({
      where: { email: session.email },
      data: { address: { push: address } },
    });
  }

  return NextResponse.json({ address });
}