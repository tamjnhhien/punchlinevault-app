import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Studio } from "@/components/studio";
import { itemName } from "@/lib/humor";
import { getCollectionNames, getItem } from "@/server/queries";

export const dynamic = "force-dynamic";
const load = cache(getItem);

export async function generateMetadata({ params }: PageProps<"/vault/[id]">): Promise<Metadata> {
  const found = await load((await params).id);
  return { title: found ? itemName(found.item, 50) : "Not found" };
}

export default async function StudioPage({ params }: PageProps<"/vault/[id]">) {
  const { id } = await params;
  const [found, collections] = await Promise.all([load(id), getCollectionNames()]);
  if (!found) notFound();
  return (
    <Studio
      key={id}
      item={found.item}
      collections={collections}
      memberOf={found.collectionIds}
    />
  );
}
