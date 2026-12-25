/** The demo's database: one JSON document in this browser's localStorage. */
import { useMemo, useSyncExternalStore } from "react";
import { itemName, type HumorItemDTO } from "@/lib/humor";
import { summarize } from "@/lib/insights";
import type { ExportCollection } from "@/lib/portability";
import { SEED_ACTIVITY, SEED_COLLECTIONS, SEED_ITEMS } from "@/lib/seed-data";
import type { CollectionDTO, Insights } from "@/server/queries";

type Activity = Insights["activity"][number];
export type Vault = {
  items: HumorItemDTO[];
  collections: ExportCollection[];
  activity: Activity[];
};

const KEY = "punchlinevault-demo";
const HOUR = 3_600_000;
const MAX_ACTIVITY = 50;

export function withSamples(vault: Vault): Vault {
  const now = Date.now();
  const at = (hoursAgo: number) => new Date(now - hoursAgo * HOUR).toISOString();
  const missing = <T extends { id: string }>(have: T[], add: T[]) => [
    ...have,
    ...add.filter((a) => !have.some((h) => h.id === a.id)),
  ];
  const items = missing(
    vault.items,
    SEED_ITEMS.map(({ key, ...seed }, i): HumorItemDTO => ({
      title: "",
      callbacks: "",
      author: "",
      source: "",
      notes: "",
      year: null,
      laughScore: null,
      durationSec: null,
      ...seed,
      id: `seed-${key}`,
      createdAt: at((i + 1) * 5),
      updatedAt: at((i + 1) * 5),
    })),
  );
  const collections = missing(
    vault.collections,
    SEED_COLLECTIONS.map(({ key, items, targetSec, ...seed }, i) => ({
      ...seed,
      id: `seed-${key}`,
      targetSec: targetSec ?? null,
      itemIds: items.map((item) => `seed-${item}`),
      createdAt: at(i + 1),
    })),
  );
  const activity = missing(
    vault.activity,
    SEED_ACTIVITY.map(({ on, type, detail = "", count = 1, hoursAgo }, i): Activity => {
      const id = `seed-${on}`;
      const collection = type.startsWith("COLLECTION")
        ? collections.find((c) => c.id === id)
        : undefined;
      const item = collection ? undefined : items.find((x) => x.id === id);
      return {
        id: `seed-activity-${i + 1}`,
        type,
        detail,
        count,
        subject: collection?.name ?? (item ? itemName(item) : ""),
        itemId: item?.id ?? null,
        collectionId: collection?.id ?? null,
        createdAt: at(hoursAgo),
      };
    }),
  );
  return { items, collections, activity };
}

let cache: Vault | null = null;
const listeners = new Set<() => void>();

export function readVault(): Vault {
  if (cache) return cache;
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) cache = JSON.parse(saved) as Vault;
  } catch {
    // Storage is blocked or damaged: carry on with samples, in memory.
  }
  cache ??= withSamples({ items: [], collections: [], activity: [] });
  return cache;
}

/** Saves first, so that a full or blocked storage leaves the vault as it was. */
export function writeVault(next: Vault) {
  const newest = <T extends { createdAt: string }>(list: T[]) =>
    [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const vault = {
    items: newest(next.items),
    collections: newest(next.collections),
    activity: newest(next.activity).slice(0, MAX_ACTIVITY),
  };
  localStorage.setItem(KEY, JSON.stringify(vault));
  cache = vault;
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  const fromOtherTab = (event: StorageEvent) => {
    if (event.key !== KEY && event.key !== null) return;
    cache = null;
    notify();
  };
  listeners.add(notify);
  window.addEventListener("storage", fromOtherTab);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", fromOtherTab);
  };
}

/** Null while rendering the static HTML, which cannot know what this browser holds. */
export function useVault(): Vault | null {
  return useSyncExternalStore(subscribe, readVault, () => null);
}

export function useCollections(vault: Vault | null): CollectionDTO[] {
  return useMemo(() => {
    const items = new Map(vault?.items.map((i) => [i.id, i]));
    return (vault?.collections ?? []).map(({ itemIds, ...c }) => ({
      ...c,
      items: itemIds.flatMap((id) => items.get(id) ?? []),
    }));
  }, [vault]);
}

export function toInsights(vault: Vault): Insights {
  return {
    ...summarize(vault.items),
    collectionCount: vault.collections.length,
    activity: vault.activity.slice(0, 8),
  };
}
