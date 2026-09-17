import { NextResponse } from "next/server";
import { getApiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sameOriginOrError } from "@/lib/security";

export async function GET() {
  const session = await getApiUser();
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
  const originError = sameOriginOrError(request);
  if (originError) return originError;
  const session = await getApiUser();
  if (!session) {
    return NextResponse.json({ message: "You must be signed in." }, { status: 401 });
  }

  const body = await request.json();
  const address = typeof body.address === "string" ? body.address.trim() : "";
  if (!address) {
    return NextResponse.json({ message: "An address is required." }, { status: 400 });
  }

  // The array predicate is evaluated while the row is locked by PostgreSQL,
  // so concurrent identical requests cannot append the same address twice.
  await prisma.$executeRaw`
    UPDATE "User"
    SET "address" = array_append("address", ${address})
    WHERE "email" = ${session.email}
      AND NOT (${address} = ANY("address"))
  `;

  return NextResponse.json({ address });
}