import { SignJWT, jwtVerify } from "jose";
import type { NextRequest, NextResponse } from "next/server";

export type MerchantSession = {
  merchantId: string;
  shopName: string;
  email: string;
};

export const MERCHANT_SESSION_COOKIE_NAME = "businessflow_session";
const sessionMaxAgeSeconds = 60 * 60 * 24 * 7;
const devSecret = "businessflow-development-secret-change-me";

function getSessionSecret(): Uint8Array {
  const secret = process.env.BUSINESSFLOW_AUTH_SECRET;

  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("BUSINESSFLOW_AUTH_SECRET is not defined.");
    }

    return new TextEncoder().encode(devSecret);
  }

  return new TextEncoder().encode(secret);
}

function isMerchantSession(value: unknown): value is MerchantSession {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const record = value as Record<string, unknown>;

  return (
    typeof record.merchantId === "string" &&
    typeof record.shopName === "string" &&
    typeof record.email === "string"
  );
}

export async function createMerchantSessionToken(
  session: MerchantSession
): Promise<string> {
  return new SignJWT(session)
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(session.merchantId)
    .setIssuedAt()
    .setExpirationTime(`${sessionMaxAgeSeconds}s`)
    .sign(getSessionSecret());
}

export async function verifyMerchantSessionToken(
  token: string
): Promise<MerchantSession | null> {
  try {
    const { payload } = await jwtVerify(token, getSessionSecret());
    return isMerchantSession(payload) ? payload : null;
  } catch {
    return null;
  }
}

export function getMerchantSessionTokenFromRequest(
  request: NextRequest
): string | null {
  return request.cookies.get(MERCHANT_SESSION_COOKIE_NAME)?.value ?? null;
}

export async function getMerchantSessionFromRequest(
  request: NextRequest
): Promise<MerchantSession | null> {
  const token = getMerchantSessionTokenFromRequest(request);

  if (!token) {
    return null;
  }

  return verifyMerchantSessionToken(token);
}

export function setMerchantSessionCookie(
  response: NextResponse,
  token: string
): void {
  response.cookies.set({
    name: MERCHANT_SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: sessionMaxAgeSeconds,
  });
}
