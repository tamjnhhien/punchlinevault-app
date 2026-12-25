import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { SetlistView } from "@/components/setlist-view";
import { getCollection, getItems } from "@/server/queries";

export const dynamic = "force-dynamic";
const load = cache(getCollection);

export async function generateMetadata({ params }: PageProps<"/setlists/[id]">): Promise<Metadata> {
  return { title: (await load((await params).id))?.name ?? "Not found" };
}

export default async function SetlistPage({ params }: PageProps<"/setlists/[id]">) {
  const { id } = await params;
  const [collection, items] = await Promise.all([load(id), getItems()]);
  if (!collection) notFound();
  return <SetlistView collection={collection} vault={items} />;
}
