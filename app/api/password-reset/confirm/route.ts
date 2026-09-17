import { NextResponse } from "next/server";
import { hashPassword, hashOneTimeToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sameOriginOrError } from "@/lib/security";
import { validatePassword } from "@/lib/validation";

export async function POST(request: Request) {
  const originError = sameOriginOrError(request);
  if (originError) return originError;
  const body = await request.json().catch(() => ({}));
  const token = String(body.token || "").trim();
  const password = String(body.password || "");
  const confirmation = String(body.passwordConfirmation || "");
  const passwordError = validatePassword(password);
  if (!token || passwordError || password !== confirmation) {
    return NextResponse.json({ message: passwordError || "Passwords do not match." }, { status: 400 });
  }

  const reset = await prisma.passwordResetToken.findFirst({ where: { tokenHash: hashOneTimeToken(token), usedAt: null, expiresAt: { gt: new Date() } } });
  if (!reset) return NextResponse.json({ message: "This password reset link is invalid or expired." }, { status: 400 });

  await prisma.$transaction([
    prisma.user.update({ where: { id: reset.userId }, data: { passwordHash: await hashPassword(password) } }),
    prisma.passwordResetToken.update({ where: { id: reset.id }, data: { usedAt: new Date() } }),
  ]);
  return NextResponse.json({ message: "Password updated. You can now sign in." });
}