import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendVerificationEmail } from "@/lib/email";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const token = String(body.token || "").trim();
    const address = String(body.address || "").trim();

    if (!token || !address) {
      return NextResponse.json({ message: "A home address is required." }, { status: 400 });
    }

    const user = await prisma.user.findFirst({
      where: {
        emailVerificationToken: token,
        emailVerificationExpiresAt: { gt: new Date() },
      },
    });

    if (!user) {
      return NextResponse.json({ message: "This onboarding link is invalid or expired." }, { status: 400 });
    }

    // The signup token temporarily authorizes this pre-login onboarding step.
    // The address is saved before email delivery so SMTP failure is recoverable.
    await prisma.user.update({ where: { id: user.id }, data: { address: [address] } });

    try {
      await sendVerificationEmail(user.email, user.name, token, request.url);
    } catch (error) {
      console.error("Verification email delivery failed:", error);
      return NextResponse.json(
        { message: "Your address was saved, but the verification email could not be sent. Configure SMTP settings and try again." },
        { status: 503 },
      );
    }

    return NextResponse.json({ email: user.email });
  } catch (error) {
    console.error("Address onboarding failed:", error);
    return NextResponse.json({ message: "Unable to save your address." }, { status: 500 });
  }
}