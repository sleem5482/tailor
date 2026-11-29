export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** FastAPI sends `detail` as a string, or as a list of field errors. */
function errorMessage(data: unknown, status: number) {
  const detail = (data as { detail?: unknown } | null)?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((d: { loc?: unknown[]; msg?: string }) => {
        const field = d.loc?.filter((p) => p !== "body").join(" ");
        return field ? `${field}: ${d.msg}` : (d.msg ?? "");
      })
      .join(". ");
  }
  return `The request failed (${status}).`;
}

type Options = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | undefined>;
  headers?: Record<string, string>;
};

async function send(url: string, { method = "GET", body, headers }: Options) {
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: { ...(body !== undefined && { "content-type": "application/json" }), ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "You seem to be offline. Check your connection and try again.");
  }
  const data: unknown = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(response.status, errorMessage(data, response.status));
  return data;
}

/** Calls a TailorEG endpoint through the proxy, e.g. `api("requests")`. */
export async function api(path: string, options: Options = {}): Promise<unknown> {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(options.query ?? {})) {
    if (value !== undefined && value !== "") query.set(key, String(value));
  }
  const suffix = query.size ? `?${query}` : "";
  try {
    return await send(`/api/backend/${path}${suffix}`, options);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      const [, lang] = window.location.pathname.split("/");
      // Session is over: a full load also clears cached account data.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(`/${lang}/login?next=${encodeURIComponent(window.location.pathname)}`);
    }
    throw error;
  }
}

export const authApi = (action: "login" | "register" | "otp-request" | "otp-verify" | "logout", body: object = {}) =>
  send(`/api/auth/${action}`, { method: "POST", body });

/** Asks for a presigned URL, uploads the file straight to storage, returns the key. */
export async function uploadPhoto(file: File): Promise<string> {
  const ticket = (await api("uploads/presign", {
    method: "POST",
    body: { filename: file.name, content_type: file.type },
  })) as { upload_url?: string; url?: string; storage_key?: string; key?: string; headers?: Record<string, string> };
  const url = ticket.upload_url ?? ticket.url;
  const key = ticket.storage_key ?? ticket.key;
  if (!url || !key) throw new ApiError(500, "The upload service sent an unexpected reply.");
  const response = await fetch(url, {
    method: "PUT",
    headers: ticket.headers ?? { "content-type": file.type },
    body: file,
  }).catch(() => null);
  if (!response?.ok) throw new ApiError(response?.status ?? 0, "The photo didn't upload. Try again.");
  return key;
}

export const mediaUrl = (key: string) => `/api/media/${key.split("/").map(encodeURIComponent).join("/")}`;
