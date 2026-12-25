"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { DashboardView } from "@/components/dashboard-view";
import { LoadingList } from "@/components/loading-list";
import { EmptyState } from "@/components/page-header";
import { SetlistView } from "@/components/setlist-view";
import { SetlistsView } from "@/components/setlists-view";
import { Studio } from "@/components/studio";
import { Button } from "@/components/ui/button";
import { VaultView } from "@/components/vault-view";
import { toInsights, useCollections, useVault } from "./store";

function Missing() {
  return (
    <EmptyState title="Nothing here" text="It was deleted, or it lives in another browser.">
      <Button variant="primary" asChild>
        <Link href="/vault">Go to the vault</Link>
      </Button>
    </EmptyState>
  );
}

export function DemoDashboard() {
  const vault = useVault();
  return vault ? <DashboardView data={toInsights(vault)} /> : <LoadingList />;
}

export function DemoVault() {
  const vault = useVault();
  return vault ? <VaultView items={vault.items} collections={vault.collections} /> : <LoadingList />;
}

export function DemoStudio() {
  const id = useSearchParams().get("id");
  const vault = useVault();
  if (!vault) return <LoadingList />;
  const item = vault.items.find((i) => i.id === id);
  if (!item) return <Missing />;
  return (
    <Studio
      key={item.id}
      item={item}
      collections={vault.collections}
      memberOf={vault.collections.filter((c) => c.itemIds.includes(item.id)).map((c) => c.id)}
    />
  );
}

export function DemoSetlists() {
  const vault = useVault();
  const collections = useCollections(vault);
  return vault ? <SetlistsView collections={collections} /> : <LoadingList />;
}

export function DemoSetlist() {
  const id = useSearchParams().get("id");
  const vault = useVault();
  const collection = useCollections(vault).find((c) => c.id === id);
  if (!vault) return <LoadingList />;
  return collection ? <SetlistView collection={collection} vault={vault.items} /> : <Missing />;
}
