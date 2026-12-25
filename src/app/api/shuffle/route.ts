import type { NextRequest } from "next/server";
import { drawItem } from "@/lib/insights";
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
    return Response.json(drawItem(await getItems(), filters.data, seen));
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Could not read the vault." }, { status: 503 });
  }
}
