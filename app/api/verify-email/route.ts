import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashOneTimeToken } from "@/lib/auth";

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token");

  if (!token) {
    return NextResponse.redirect(new URL("/login?verified=invalid", request.url));
  }

  // The token is single-use: it is cleared immediately after verification.
  const user = await prisma.user.findFirst({
    where: {
      emailVerificationToken: hashOneTimeToken(token),
      emailVerificationExpiresAt: { gt: new Date() },
    },
  });

  if (!user) {
    return NextResponse.redirect(new URL("/login?verified=invalid", request.url));
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      emailVerifiedAt: new Date(),
      emailVerificationToken: null,
      emailVerificationExpiresAt: null,
    },
  });

  return NextResponse.redirect(new URL("/login?verified=success", request.url));
}
