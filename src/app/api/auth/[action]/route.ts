import { NextResponse, type NextRequest } from "next/server";
import { callBackend } from "@/server/backend";
import { clearSession, isSameOrigin, setSession, type Tokens } from "@/server/session";

const ACTIONS: Record<string, string> = {
  login: "auth/login",
  register: "auth/register",
  "otp-request": "auth/otp/request",
  "otp-verify": "auth/otp/verify",
};

export async function POST(request: NextRequest, context: RouteContext<"/api/auth/[action]">) {
  const { action } = await context.params;
  if (!isSameOrigin(request)) {
    return NextResponse.json({ detail: "Cross-origin request blocked" }, { status: 403 });
  }

  if (action === "logout") {
    const response = NextResponse.json({ ok: true });
    clearSession(response);
    return response;
  }

  const path = Object.hasOwn(ACTIONS, action) ? ACTIONS[action] : undefined;
  if (!path) return NextResponse.json({ detail: "Not found" }, { status: 404 });

  const upstream = await callBackend({ method: "POST", path, body: await request.text() });
  const data = (await upstream.json().catch(() => ({}))) as Partial<Tokens> & Record<string, unknown>;

  if (!upstream.ok) return NextResponse.json(data, { status: upstream.status });

  if (data.access_token && data.refresh_token) {
    const response = NextResponse.json({ ok: true });
    setSession(request, response, data as Tokens);
    return response;
  }
  return NextResponse.json(data);
}
