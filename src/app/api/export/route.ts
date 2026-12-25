import type { NextRequest } from "next/server";
import { toCsv, toJson } from "@/lib/portability";
import { getVaultExport } from "@/server/queries";

export async function GET(request: NextRequest) {
  const format = request.nextUrl.searchParams.get("format") ?? "json";
  if (format !== "json" && format !== "csv") {
    return Response.json({ error: "format must be json or csv" }, { status: 400 });
  }
  try {
    const data = await getVaultExport();
    const day = new Date().toISOString().slice(0, 10);
    return new Response(format === "json" ? toJson(data) : toCsv(data), {
      headers: {
        "Content-Type": `${format === "json" ? "application/json" : "text/csv"}; charset=utf-8`,
        "Content-Disposition": `attachment; filename="punchlinevault-${day}.${format}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Could not read the vault." }, { status: 503 });
  }
}
