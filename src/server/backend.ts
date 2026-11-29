import "server-only";
import { serverConfig } from "./config";
import { handleDemo } from "./demo/handler";
import type { Tokens } from "./session";

export type BackendCall = {
  method: string;
  /** Path below the API prefix, already URL-encoded, e.g. `requests/abc/offers`. */
  path: string;
  search?: string;
  body?: string;
  token?: string;
  headers?: Record<string, string>;
};

/** One doorway to the API: the real FastAPI service, or the demo stand-in. */
export async function callBackend(call: BackendCall): Promise<Response> {
  if (serverConfig.demo) return handleDemo(call);

  const headers: Record<string, string> = { accept: "application/json", ...call.headers };
  if (call.body) headers["content-type"] = "application/json";
  if (call.token) headers.authorization = `Bearer ${call.token}`;

  try {
    return await fetch(`${serverConfig.apiUrl}${serverConfig.apiPrefix}/${call.path}${call.search ?? ""}`, {
      method: call.method,
      headers,
      body: call.body || undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    return Response.json(
      { detail: "The TailorEG API isn't responding. Check that it is running and try again." },
      { status: 502 },
    );
  }
}

const inFlight = new Map<string, Promise<Tokens | null>>();

/** Parallel requests share one refresh, in case the API rotates refresh tokens. */
export function refreshTokens(refreshToken: string): Promise<Tokens | null> {
  let pending = inFlight.get(refreshToken);
  if (!pending) {
    pending = callBackend({
      method: "POST",
      path: "auth/refresh",
      body: JSON.stringify({ refresh_token: refreshToken }),
    }).then(async (res) => (res.ok ? ((await res.json()) as Tokens) : null));
    inFlight.set(refreshToken, pending);
    // Keep the result briefly for requests that were already on their way.
    pending.finally(() => setTimeout(() => inFlight.delete(refreshToken), 10_000));
  }
  return pending;
}
