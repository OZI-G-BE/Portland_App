import { NextResponse } from "next/server";
import { createOneTimeToken, hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { consumeRateLimit, getRequestAddress } from "@/lib/rate-limit";
import { sameOriginOrError } from "@/lib/security";
import { validatePassword } from "@/lib/validation";
import { sendVerificationEmail } from "@/lib/email";

export async function POST(request: Request) {
  try {
    const originError = sameOriginOrError(request);
    if (originError) return originError;
    const rate = await consumeRateLimit(`signup:ip:${getRequestAddress(request)}`, 11, 60 * 60 * 1000);
    if (!rate.allowed) return NextResponse.json({ message: "Too many signup attempts. Try again later." }, { status: 429 });
    const body = await request.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const passwordConfirmation = String(body.passwordConfirmation || "");
    const phone = String(body.phone || "").trim();

    if (!name || !email || !password || !phone) {
      return NextResponse.json(
        { message: "Name, email, password, and phone are required." },
        { status: 400 },
      );
    }

    const passwordError = validatePassword(password);
    if (passwordError) return NextResponse.json({ message: passwordError }, { status: 400 });
    if (password !== passwordConfirmation) {
      return NextResponse.json({ message: "Passwords do not match." }, { status: 400 });
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });

    if (existingUser) {
      return NextResponse.json(
        { message: "An account with that email already exists." },
        { status: 409 },
      );
    }

    // Store only a random, expiring capability. The account cannot log in
    // until this token is redeemed by the email verification route.
    const { token: verificationToken, tokenHash: verificationTokenHash } = createOneTimeToken();
    await prisma.user.create({
      data: {
        name,
        email,
        passwordHash: await hashPassword(password),
        phone,
        emailVerificationToken: verificationTokenHash,
        emailVerificationExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        role: "customer",
      },
    });

    await sendVerificationEmail(email, name, verificationToken, request.url).catch((error) => {
      console.error("Verification email failed after signup:", error);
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
    console.error("Signup failed:", error);
    return NextResponse.json(
      { message: "Unable to create account." },
      { status: 500 },
    );
  }
}
