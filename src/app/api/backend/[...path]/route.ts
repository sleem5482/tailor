import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "@/lib/cookies";
import { callBackend, refreshTokens } from "@/server/backend";
import { clearSession, isSameOrigin, setSession, type Tokens } from "@/server/session";

/**
 * Backend-for-frontend proxy: attaches the access token from the httpOnly
 * cookie, refreshes it once on 401, and passes the API response through.
 */
async function handle(request: NextRequest, context: RouteContext<"/api/backend/[...path]">) {
  const { path } = await context.params;

  if (path[0] === "auth" || path.some((s) => s === "." || s === ".." || /[/\\]/.test(s))) {
    return NextResponse.json({ detail: "Not found" }, { status: 404 });
  }
  if (request.method !== "GET" && !isSameOrigin(request)) {
    return NextResponse.json({ detail: "Cross-origin request blocked" }, { status: 403 });
  }

  const idempotency = request.headers.get("x-idempotency-key");
  const call = {
    method: request.method,
    path: path.map(encodeURIComponent).join("/"),
    search: request.nextUrl.search,
    body: request.method === "GET" ? undefined : await request.text(),
    headers: idempotency ? { "x-idempotency-key": idempotency } : undefined,
  };

  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;
  let upstream = await callBackend({ ...call, token: request.cookies.get(ACCESS_COOKIE)?.value });
  let renewed: Tokens | null = null;

  if (upstream.status === 401 && refresh) {
    renewed = await refreshTokens(refresh);
    if (renewed) upstream = await callBackend({ ...call, token: renewed.access_token });
  }

  const empty = upstream.status === 204 || upstream.status === 205;
  const response = new NextResponse(empty ? null : await upstream.text(), {
    status: upstream.status,
    headers: {
      "content-type": upstream.headers.get("content-type") ?? "application/json",
      "cache-control": "no-store",
    },
  });

  if (renewed) setSession(request, response, renewed);
  if (upstream.status === 401) clearSession(response);
  return response;
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
