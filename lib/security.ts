import { NextResponse } from "next/server";

export function sameOriginOrError(request: Request) {
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const expected = new URL(request.url).origin;
  const supplied = origin || (referer ? new URL(referer).origin : null);

  if (supplied && supplied !== expected) {
    return NextResponse.json({ message: "Cross-origin request rejected." }, { status: 403 });
  }

  return null;
}