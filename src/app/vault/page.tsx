import type { Metadata } from "next";
import { VaultView } from "@/components/vault-view";
import { getCollectionNames, getItems } from "@/server/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Vault" };

export default async function VaultPage() {
  const [items, collections] = await Promise.all([getItems(), getCollectionNames()]);
  return <VaultView items={items} collections={collections} />;
}
