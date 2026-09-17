import { NextResponse } from "next/server";
import { createOneTimeToken } from "@/lib/auth";
import { sendPasswordResetEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { consumeRateLimit, getRequestAddress } from "@/lib/rate-limit";
import { sameOriginOrError } from "@/lib/security";

export async function POST(request: Request) {
  const originError = sameOriginOrError(request);
  if (originError) return originError;
  const rate = await consumeRateLimit(`password-reset:ip:${getRequestAddress(request)}`, 11, 60 * 60 * 1000);
  if (!rate.allowed) return NextResponse.json({ message: "Too many requests. Try again later." }, { status: 429 });
  const body = await request.json().catch(() => ({}));
  const email = String(body.email || "").trim().toLowerCase();
  const user = email ? await prisma.user.findUnique({ where: { email } }) : null;

  if (user) {
    const { token, tokenHash } = createOneTimeToken();
    await prisma.passwordResetToken.deleteMany({ where: { userId: user.id, usedAt: null } });
    await prisma.passwordResetToken.create({ data: { userId: user.id, tokenHash, expiresAt: new Date(Date.now() + 60 * 60 * 1000) } });
    try {
      await sendPasswordResetEmail(user.email, user.name, token, request.url);
    } catch (error) {
      console.error("Password reset email failed:", error);
    }
  }

  return NextResponse.json({ message: "If an account exists for that email, reset instructions have been sent." });
}