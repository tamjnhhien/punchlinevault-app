import type { Metadata } from "next";
import { SetlistsView } from "@/components/setlists-view";
import { getCollections } from "@/server/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Setlists" };

export default async function SetlistsPage() {
  return <SetlistsView collections={await getCollections()} />;
}
