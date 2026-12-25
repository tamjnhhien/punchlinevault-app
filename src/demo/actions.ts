/** Same functions as src/server/actions.ts, working on this browser's storage. */
import { z } from "zod";
import {
  STATUSES,
  STATUS_LABEL,
  itemName,
  type HumorItemDTO,
} from "@/lib/humor";
import {
  collectionInputSchema,
  itemInputSchema,
  type CollectionInput,
  type ItemInput,
} from "@/lib/schemas";
import type { ActionResult } from "@/server/actions";
import { readVault, withSamples, writeVault, type Vault } from "./store";

class UserError extends Error {}
const GONE = "That no longer exists. It may have been deleted elsewhere.";
const LAUGH_WINDOW_MS = 10 * 60_000;

async function run<T>(work: (vault: Vault) => { vault: Vault; data: T }): Promise<ActionResult<T>> {
  try {
    const { vault, data } = work(readVault());
    writeVault(vault);
    return { ok: true, data };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const fields: Record<string, string> = {};
      for (const issue of error.issues) fields[String(issue.path[0])] ??= issue.message;
      return { ok: false, error: error.issues[0].message, fields };
    }
    if (error instanceof UserError) return { ok: false, error: error.message };
    console.error(error);
    return { ok: false, error: "This browser’s storage is full or blocked. Nothing was saved." };
  }
}

type Entry = Vault["activity"][number];
export function log(
  vault: Vault,
  entry: Pick<Entry, "type" | "subject"> & Partial<Entry>,
): Vault {
  const added: Entry = {
    id: crypto.randomUUID(),
    detail: "",
    count: 1,
    itemId: null,
    collectionId: null,
    createdAt: new Date().toISOString(),
    ...entry,
  };
  return { ...vault, activity: [added, ...vault.activity] };
}

function changeItem(vault: Vault, id: string, patch: Partial<HumorItemDTO>) {
  const current = vault.items.find((i) => i.id === id);
  if (!current) throw new UserError(GONE);
  const item = { ...current, ...patch, updatedAt: new Date().toISOString() };
  return { item, vault: { ...vault, items: vault.items.map((i) => (i.id === id ? item : i)) } };
}

type Collection = Vault["collections"][number];
function changeCollection(vault: Vault, id: string, change: (c: Collection) => Partial<Collection>) {
  const current = vault.collections.find((c) => c.id === id);
  if (!current) throw new UserError(GONE);
  const collection = { ...current, ...change(current) };
  return {
    collection,
    vault: {
      ...vault,
      collections: vault.collections.map((c) => (c.id === id ? collection : c)),
    },
  };
}

export async function createItem(input: ItemInput) {
  return run((vault) => {
    const now = new Date().toISOString();
    const parsed = itemInputSchema.parse(input);
    const item: HumorItemDTO = {
      ...parsed,
      tags: [...new Set(parsed.tags)],
      id: crypto.randomUUID(),
      laughs: 0,
      createdAt: now,
      updatedAt: now,
    };
    return {
      vault: log(
        { ...vault, items: [item, ...vault.items] },
        { type: "ITEM_CREATED", subject: itemName(item), itemId: item.id },
      ),
      data: item,
    };
  });
}

export async function updateItem(id: string, input: ItemInput) {
  return run((vault) => {
    const parsed = itemInputSchema.parse(input);
    const next = changeItem(vault, id, { ...parsed, tags: [...new Set(parsed.tags)] });
    return {
      vault: log(next.vault, { type: "ITEM_UPDATED", subject: itemName(next.item), itemId: id }),
      data: next.item,
    };
  });
}

export async function setItemStatus(id: string, status: string) {
  return run((vault) => {
    const value = z.enum(STATUSES).parse(status);
    const next = changeItem(vault, id, { status: value });
    return {
      vault: log(next.vault, {
        type: "STATUS_CHANGED",
        subject: itemName(next.item),
        detail: STATUS_LABEL[value],
        itemId: id,
      }),
      data: null,
    };
  });
}

export async function deleteItem(id: string) {
  return run((vault) => {
    const item = vault.items.find((i) => i.id === id);
    if (!item) throw new UserError(GONE);
    return {
      vault: log(
        {
          items: vault.items.filter((i) => i.id !== id),
          collections: vault.collections.map((c) => ({
            ...c,
            itemIds: c.itemIds.filter((x) => x !== id),
          })),
          activity: vault.activity.map((a) => (a.itemId === id ? { ...a, itemId: null } : a)),
        },
        { type: "ITEM_DELETED", subject: itemName(item) },
      ),
      data: null,
    };
  });
}

export async function addLaugh(id: string) {
  return run((vault) => {
    const current = vault.items.find((i) => i.id === id);
    const next = changeItem(vault, id, { laughs: (current?.laughs ?? 0) + 1 });
    const [latest, ...older] = vault.activity;
    // Fold a burst of laughs into one activity entry.
    const sameBurst =
      latest?.type === "LAUGHED" &&
      latest.itemId === id &&
      Date.now() - new Date(latest.createdAt).getTime() < LAUGH_WINDOW_MS;
    return {
      vault: log(sameBurst ? { ...next.vault, activity: older } : next.vault, {
        type: "LAUGHED",
        subject: itemName(next.item),
        itemId: id,
        count: sameBurst ? latest.count + 1 : 1,
      }),
      data: next.item.laughs,
    };
  });
}

export async function createCollection(input: CollectionInput) {
  return run((vault) => {
    const collection: Collection = {
      ...collectionInputSchema.parse(input),
      id: crypto.randomUUID(),
      itemIds: [],
      createdAt: new Date().toISOString(),
    };
    const { id, name } = collection;
    return {
      vault: log(
        { ...vault, collections: [collection, ...vault.collections] },
        { type: "COLLECTION_CREATED", subject: name, collectionId: id },
      ),
      data: { id, name },
    };
  });
}

export async function updateCollection(id: string, input: CollectionInput) {
  return run((vault) => {
    const parsed = collectionInputSchema.parse(input);
    const next = changeCollection(vault, id, () => parsed);
    return {
      vault: log(next.vault, { type: "COLLECTION_UPDATED", subject: parsed.name, collectionId: id }),
      data: null,
    };
  });
}

export async function deleteCollection(id: string) {
  return run((vault) => {
    const collection = vault.collections.find((c) => c.id === id);
    if (!collection) throw new UserError(GONE);
    return {
      vault: log(
        {
          ...vault,
          collections: vault.collections.filter((c) => c.id !== id),
          activity: vault.activity.map((a) =>
            a.collectionId === id ? { ...a, collectionId: null } : a,
          ),
        },
        { type: "COLLECTION_DELETED", subject: collection.name },
      ),
      data: null,
    };
  });
}

export async function addToCollection(collectionId: string, itemIds: string[]) {
  return run((vault) => {
    const known = new Set(vault.items.map((i) => i.id));
    let added = 0;
    const next = changeCollection(vault, collectionId, (c) => {
      const fresh = [...new Set(itemIds)].filter((id) => known.has(id) && !c.itemIds.includes(id));
      added = fresh.length;
      return { itemIds: [...c.itemIds, ...fresh] };
    });
    return { vault: next.vault, data: added };
  });
}

export async function removeFromCollection(collectionId: string, itemId: string) {
  return run((vault) => ({
    vault: changeCollection(vault, collectionId, (c) => ({
      itemIds: c.itemIds.filter((id) => id !== itemId),
    })).vault,
    data: null,
  }));
}

export async function reorderCollection(collectionId: string, itemIds: string[]) {
  return run((vault) => ({
    vault: changeCollection(vault, collectionId, (c) => {
      if ([...itemIds].sort().join() !== [...c.itemIds].sort().join()) {
        throw new UserError("This setlist changed in another tab. Reload to get the latest order.");
      }
      return { itemIds };
    }).vault,
    data: null,
  }));
}

export async function loadSampleContent() {
  return run((vault) => {
    const next = withSamples(vault);
    return { vault: next, data: next.items.length - vault.items.length };
  });
}
