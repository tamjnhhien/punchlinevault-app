import { revalidatePath } from "next/cache";
import { z } from "zod";
import { MAX_IMPORT_BYTES } from "@/lib/portability";
import { commitImport, previewImport } from "@/server/import";

const bodySchema = z.object({
  kind: z.enum(["json", "csv"]),
  content: z.string().max(MAX_IMPORT_BYTES),
  mode: z.enum(["preview", "commit"]),
  onExisting: z.enum(["skip", "update"]).default("skip"),
});

export async function POST(request: Request) {
  // Requiring JSON makes browsers preflight cross-site requests, which we never allow.
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return Response.json({ error: "Send application/json" }, { status: 415 });
  }
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return Response.json({ error: "The file could not be read, or is over 4 MB." }, { status: 400 });
  }
  const { kind, content, mode, onExisting } = body.data;
  try {
    if (mode === "preview") return Response.json(await previewImport(kind, content));
    const result = await commitImport(kind, content, onExisting);
    if (result.errors.length) return Response.json(result, { status: 422 });
    revalidatePath("/", "layout");
    return Response.json(result);
  } catch (error) {
    console.error(error);
    return Response.json(
      { error: "The import was rolled back. Your vault is unchanged." },
      { status: 500 },
    );
  }
}
