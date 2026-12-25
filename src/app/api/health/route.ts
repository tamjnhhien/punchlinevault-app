import { db } from "@/server/db";

export const dynamic = "force-dynamic";

/** Used by Docker and CI. Says nothing about the cause: this route skips the password. */
export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  try {
    await db.$queryRaw`SELECT 1`;
    return Response.json({ status: "ok", database: "up" }, { headers });
  } catch (error) {
    console.error("Health check failed:", error);
    return Response.json({ status: "error", database: "down" }, { status: 503, headers });
  }
}
