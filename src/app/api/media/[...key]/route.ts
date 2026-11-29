import { NextResponse, type NextRequest } from "next/server";
import { serverConfig } from "@/server/config";
import { demoStore } from "@/server/demo/store";

/**
 * Resolves a storage key to an image. The API has no "download" endpoint, so in
 * live mode this redirects to TAILOREG_MEDIA_BASE_URL when it is set.
 */
export async function GET(request: NextRequest, context: RouteContext<"/api/media/[...key]">) {
  const { key } = await context.params;
  const joined = key.join("/");

  if (serverConfig.demo) {
    const file = demoStore().files.get(joined);
    if (!file) return new NextResponse(null, { status: 404 });
    return new NextResponse(new Uint8Array(file.bytes), {
      headers: {
        "content-type": file.type,
        "x-content-type-options": "nosniff",
        "cache-control": "private, max-age=300",
      },
    });
  }

  if (!serverConfig.mediaBaseUrl || key.some((s) => s === "." || s === "..")) {
    return new NextResponse(null, { status: 404 });
  }
  return NextResponse.redirect(`${serverConfig.mediaBaseUrl}/${key.map(encodeURIComponent).join("/")}`);
}
