import { NextResponse } from "next/server";
import { createSessionToken, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { consumeRateLimit, getRequestAddress } from "@/lib/rate-limit";
import { sameOriginOrError } from "@/lib/security";

export async function POST(request: Request) {
  try {
    const originError = sameOriginOrError(request);
    if (originError) return originError;
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!email || !password) {
      return NextResponse.json(
        { message: "Email and password are required." },
        { status: 400 },
      );
    }

    const rate = await consumeRateLimit(`login:ip:${getRequestAddress(request)}`, 10, 15 * 60 * 1000);
    const accountRate = await consumeRateLimit(`login:account:${email}`, 8, 15 * 60 * 1000);
    if (!rate.allowed || !accountRate.allowed) {
      return NextResponse.json({ message: "Too many login attempts. Try again later." }, { status: 429 });
    }

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      return NextResponse.json(
        { message: "Invalid email or password." },
        { status: 401 },
      );
    }

    const passwordIsValid = await verifyPassword(password, user.passwordHash);

    if (!passwordIsValid) {
      return NextResponse.json(
        { message: "Invalid email or password." },
        { status: 401 },
      );
    }

    if (!user.emailVerifiedAt) {
      return NextResponse.json(
        { message: "Please verify your email before logging in." },
        { status: 403 },
      );
    }

    const token = createSessionToken({
      email: user.email,
      name: user.name,
      role: user.role,
    });

    const response = NextResponse.json({
      message: "Login successful.",
      user: {
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });

    response.cookies.set("portland_session", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24,
    });

    return response;
  } catch {
    return NextResponse.json(
      { message: "Unable to process login request." },
      { status: 500 },
    );
  }
}
