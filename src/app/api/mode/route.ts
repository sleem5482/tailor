import { connection } from "next/server";
import { serverConfig } from "@/server/config";

/** Read at request time so one build works in demo and live mode. */
export async function GET() {
  await connection();
  return Response.json({ demo: serverConfig.demo });
}
