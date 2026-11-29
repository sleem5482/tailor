import "server-only";
import type { NextRequest, NextResponse } from "next/server";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "@/lib/cookies";

export type Tokens = { access_token: string; refresh_token: string };

const MAX_AGE = 60 * 60 * 24 * 30;

const isHttps = (request: NextRequest) =>
  (request.headers.get("x-forwarded-proto") ?? request.nextUrl.protocol).startsWith("https");

/** Tokens live only in httpOnly cookies. Browser scripts never see them. */
export function setSession(request: NextRequest, response: NextResponse, tokens: Tokens) {
  const options = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isHttps(request),
    path: "/",
    maxAge: MAX_AGE,
  };
  response.cookies.set(ACCESS_COOKIE, tokens.access_token, options);
  response.cookies.set(REFRESH_COOKIE, tokens.refresh_token, options);
}

export function clearSession(response: NextResponse) {
  response.cookies.delete(ACCESS_COOKIE);
  response.cookies.delete(REFRESH_COOKIE);
}

/** Reject cross-origin writes. */
export function isSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
