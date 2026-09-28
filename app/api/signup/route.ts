import { NextResponse } from "next/server";
import { createOneTimeToken, hashPassword } from "@/lib/auth";
import { sendVerificationEmail } from "@/lib/email";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { consumeRateLimit, getRequestAddress } from "@/lib/rate-limit";
import { sameOriginOrError } from "@/lib/security";
import { safeErrorMessage, validateSignupInput } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const originError = sameOriginOrError(request);
    if (originError) return originError;
    const rate = await consumeRateLimit(`signup:ip:${getRequestAddress(request)}`, 11, 60 * 60 * 1000);
    if (!rate.allowed) return NextResponse.json({ message: "Too many signup attempts. Try again later." }, { status: 429 });

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ message: "A valid request body is required." }, { status: 400 });
    }

    let parsed;
    try {
      parsed = validateSignupInput(body);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Invalid request data.';
      return NextResponse.json({ message: message.replace('Validation error: ', '') }, { status: 400 });
    }

    const { name, email, password, passwordConfirmation, phone } = parsed;
    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await prisma.user.findUnique({ where: { email: normalizedEmail } });

    if (existingUser) {
      return NextResponse.json(
        { message: "An account with that email already exists." },
        { status: 409 },
      );
    }

    const { token: verificationToken, tokenHash: verificationTokenHash } = createOneTimeToken();
    await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        passwordHash: await hashPassword(password),
        phone: phone.trim(),
        emailVerificationToken: verificationTokenHash,
        emailVerificationExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        role: "customer",
      },
    });

    await sendVerificationEmail(normalizedEmail, name.trim(), verificationToken, request.url).catch((error) => {
      logger.error('Verification email failed after signup', { error: safeErrorMessage(error), email: normalizedEmail });
    });

    const response = NextResponse.json(
      {
        message: "Account created. Complete your address details to continue.",
        onboardingToken: verificationToken,
      },
      { status: 201 },
    );

    return response;
  } catch (error) {
    logger.error('Signup failed', { error: safeErrorMessage(error) });
    return NextResponse.json(
      { message: "Unable to create account." },
      { status: 500 },
    );
  }
}
