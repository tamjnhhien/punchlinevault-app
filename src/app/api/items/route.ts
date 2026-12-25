import { getItems } from "@/server/queries";

export const dynamic = "force-dynamic";

/** Feeds the command palette, which searches in the browser. */
export async function GET() {
  try {
    return Response.json(await getItems());
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Could not read the vault." }, { status: 503 });
  }
}
