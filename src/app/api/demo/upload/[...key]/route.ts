import { NextResponse, type NextRequest } from "next/server";
import { serverConfig } from "@/server/config";
import { demoStore } from "@/server/demo/store";
import { isSameOrigin } from "@/server/session";

const MAX_BYTES = 8 * 1024 * 1024;
const MAX_FILES = 40;
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic"];

/** Stand-in for object storage while running in demo mode. */
export async function PUT(request: NextRequest, context: RouteContext<"/api/demo/upload/[...key]">) {
  if (!serverConfig.demo) return new NextResponse(null, { status: 404 });
  if (!isSameOrigin(request)) return new NextResponse(null, { status: 403 });

  const key = (await context.params).key.join("/");
  const store = demoStore();
  const type = request.headers.get("content-type") ?? "";
  if (!store.pendingUploads.has(key) || !TYPES.includes(type)) {
    return NextResponse.json({ detail: "Upload not allowed" }, { status: 400 });
  }
  const bytes = Buffer.from(await request.arrayBuffer());
  if (bytes.length > MAX_BYTES) return NextResponse.json({ detail: "File is too large" }, { status: 413 });

  if (store.files.size >= MAX_FILES) store.files.delete(store.files.keys().next().value!);
  store.files.set(key, { bytes, type });
  store.pendingUploads.delete(key);
  return new NextResponse(null, { status: 200 });
}
