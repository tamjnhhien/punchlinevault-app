import type { NextRequest } from "next/server";
import { matchesFilters } from "@/lib/humor";
import { filtersSchema } from "@/lib/schemas";
import { getItems } from "@/server/queries";

/** Draws one random item matching the filters, avoiding the ids in `seen` while it can. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const filters = filtersSchema.safeParse({
    query: params.get("query") ?? undefined,
    status: params.get("status"),
    format: params.get("format"),
    style: params.get("style"),
  });
  if (!filters.success) {
    return Response.json({ error: "Those filters are not valid." }, { status: 400 });
  }
  const seen = (params.get("seen") ?? "").split(",").filter(Boolean);
  try {
    const pool = (await getItems()).filter((i) => matchesFilters(i, filters.data));
    const unseen = pool.filter((i) => !seen.includes(i.id));
    // Everything has been shown: start over, but never repeat the last one back to back.
    const again = pool.length > 1 ? pool.filter((i) => i.id !== seen.at(-1)) : pool;
    const from = unseen.length ? unseen : again;
    return Response.json({
      item: from[Math.floor(Math.random() * from.length)] ?? null,
      poolSize: pool.length,
    });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Could not read the vault." }, { status: 503 });
  }
}
