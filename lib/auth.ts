import { cookies } from "next/headers";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";

export type SessionUser = {
  email: string;
  name: string;
  role: "admin" | "customer";
};

type SessionClaims = SessionUser & { expiresAt: number };

export const SESSION_COOKIE = "portland_session";
const DEFAULT_SECRET = "portland-dev-secret-change-me";
const AUTH_SECRET = process.env.AUTH_SECRET;

function getAuthSecret() {
  if (!AUTH_SECRET || AUTH_SECRET === DEFAULT_SECRET || AUTH_SECRET.length < 32) {
    throw new Error("AUTH_SECRET must be configured with at least 32 characters");
  }
  return AUTH_SECRET;
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, passwordHash: string) {
  return bcrypt.compare(password, passwordHash);
}

export function createOneTimeToken() {
  const token = randomBytes(32).toString("hex");
  return { token, tokenHash: createHash("sha256").update(token).digest("hex") };
}

export function hashOneTimeToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function createSessionToken(session: SessionUser) {
  // The cookie is self-contained, so the expiry must be signed with the claims;
  // otherwise a user could extend a token by editing its payload.
  const claims: SessionClaims = {
    ...session,
    expiresAt: Date.now() + 1000 * 60 * 60 * 24,
  };
  const payload = Buffer.from(JSON.stringify(claims)).toString("base64url");
  const signature = createHmac("sha256", getAuthSecret())
    .update(payload)
    .digest("base64url");

  return `${payload}.${signature}`;
}

export function verifySessionToken(token: string | undefined): SessionUser | null {
  if (!token) {
    return null;
  }

  const [payload, signature] = token.split(".");

  if (!payload || !signature) {
    return null;
  }

  // Verify the signature before parsing or trusting any identity or role data.
  const expectedSignature = createHmac("sha256", getAuthSecret())
    .update(payload)
    .digest("base64url");

  const a = Buffer.from(signature);
  const b = Buffer.from(expectedSignature);

  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Partial<SessionClaims>;
    if (
      !parsed.email ||
      !parsed.name ||
      !parsed.expiresAt ||
      parsed.expiresAt <= Date.now() ||
      (parsed.role !== "admin" && parsed.role !== "customer")
    ) {
      return null;
    }
    return { email: parsed.email, name: parsed.name, role: parsed.role };
  } catch {
    return null;
  }
}

export async function getSession() {
  // Server Components and route handlers use the same cookie verification path.
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  return verifySessionToken(token);
}

export async function requireSession() {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  return session;
}

export async function requireUser() {
  return requireSession();
}

export async function requireAdmin() {
  const session = await requireSession();
  if (session.role !== "admin") {
    redirect("/");
  }
  return session;
}

export async function getApiUser() {
  return getSession();
}

export async function getApiAdmin() {
  const session = await getSession();
  return session?.role === "admin" ? session : null;
}
