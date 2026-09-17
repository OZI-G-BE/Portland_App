import { NextResponse } from "next/server";
import { getApiUser, hashPassword, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sameOriginOrError } from "@/lib/security";
import { validatePassword } from "@/lib/validation";

export async function POST(request: Request) {
  const originError = sameOriginOrError(request);
  if (originError) return originError;
  const session = await getApiUser();
  if (!session) return NextResponse.json({ message: "You must be signed in." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const currentPassword = String(body.currentPassword || "");
  const password = String(body.password || "");
  const confirmation = String(body.passwordConfirmation || "");
  const passwordError = validatePassword(password);
  const user = await prisma.user.findUnique({ where: { email: session.email } });
  if (!user || !(await verifyPassword(currentPassword, user.passwordHash))) {
    return NextResponse.json({ message: "Current password is incorrect." }, { status: 400 });
  }
  if (passwordError || password !== confirmation) return NextResponse.json({ message: passwordError || "Passwords do not match." }, { status: 400 });
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(password) } });
  return NextResponse.json({ message: "Password changed successfully." });
}