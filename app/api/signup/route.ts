import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const phone = String(body.phone || "").trim();

    if (!name || !email || !password || !phone) {
      return NextResponse.json(
        { message: "Name, email, password, and phone are required." },
        { status: 400 },
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { message: "Password must be at least 6 characters long." },
        { status: 400 },
      );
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
    const verificationToken = randomBytes(32).toString("hex");
    await prisma.user.create({
      data: {
        name,
        email,
        passwordHash: await hashPassword(password),
        phone,
        emailVerificationToken: verificationToken,
        emailVerificationExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        role: "customer",
      },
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
