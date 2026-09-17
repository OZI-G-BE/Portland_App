import { NextResponse } from "next/server";
import { sameOriginOrError } from "@/lib/security";

export async function POST(request: Request) {
  const originError = sameOriginOrError(request);
  if (originError) return originError;
  const response = NextResponse.redirect(new URL("/login", request.url));

  response.cookies.set("portland_session", "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });

  return response;
}
