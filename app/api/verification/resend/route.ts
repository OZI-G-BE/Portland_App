import { NextResponse } from "next/server";
import { createOneTimeToken } from "@/lib/auth";
import { sendVerificationEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { consumeRateLimit, getRequestAddress } from "@/lib/rate-limit";
import { sameOriginOrError } from "@/lib/security";

export async function POST(request: Request) {
  const originError = sameOriginOrError(request);
  if (originError) return originError;
  const body = await request.json().catch(() => ({}));
  const email = String(body.email || "").trim().toLowerCase();
  const rate = await consumeRateLimit(`verification:resend:ip:${getRequestAddress(request)}`, 11, 60 * 60 * 1000);
  if (!rate.allowed) return NextResponse.json({ message: "Too many requests. Try again later." }, { status: 429 });

  const user = email ? await prisma.user.findUnique({ where: { email } }) : null;
  if (user && !user.emailVerifiedAt) {
    const { token, tokenHash } = createOneTimeToken();
    await prisma.user.update({
      where: { id: user.id },
      data: { emailVerificationToken: tokenHash, emailVerificationExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) },
    });
    try {
      await sendVerificationEmail(user.email, user.name, token, request.url);
    } catch (error) {
      console.error("Verification resend failed:", error);
    }
  }

  return NextResponse.json({ message: "If the account needs verification, a new email has been sent." });
}