import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "@/lib/cookies";
import { isLocale, LANG_COOKIE, type Locale } from "@/lib/i18n";

const PRIVATE = ["customer", "tailor", "admin", "account"];

function preferredLocale(request: NextRequest): Locale {
  const saved = request.cookies.get(LANG_COOKIE)?.value;
  if (saved && isLocale(saved)) return saved;
  return request.headers.get("accept-language")?.trim().toLowerCase().startsWith("ar") ? "ar" : "en";
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const [, first = "", section = ""] = pathname.split("/");

  if (!isLocale(first)) {
    const url = request.nextUrl.clone();
    url.pathname = `/${preferredLocale(request)}${pathname === "/" ? "" : pathname}`;
    return NextResponse.redirect(url);
  }

  // A quick redirect for signed-out visitors. The API remains the real gatekeeper.
  const signedIn = request.cookies.has(REFRESH_COOKIE) || request.cookies.has(ACCESS_COOKIE);
  if (PRIVATE.includes(section) && !signedIn) {
    const url = request.nextUrl.clone();
    url.pathname = `/${first}/login`;
    url.search = `?next=${encodeURIComponent(pathname)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
