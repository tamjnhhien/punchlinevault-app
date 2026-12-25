/** Decides what an import would do. Pure, so the dry run and the real run cannot disagree. */
import { itemName, type Format, type Status } from "./humor";
import type { ImportError, ParsedImport } from "./portability";
import type { ImportCollection, ImportItem } from "./schemas";

/** What to do with records that are already in the vault. */
export type OnExisting = "skip" | "update";

export type VaultSnapshot = {
  items: { id: string; format: string; setup: string; punchline: string }[];
  collections: { id: string; name: string }[];
};

type Planned<T> = { data: T; existingId: string | null };
export type ImportPlan = {
  errors: ParsedImport["errors"];
  items: Planned<ImportItem>[];
  collections: Planned<ImportCollection>[];
};

const contentKey = (i: { format: string; setup: string; punchline: string }) =>
  JSON.stringify([i.format, i.setup, i.punchline]);

export function planImport(parsed: ParsedImport, vault: VaultSnapshot): ImportPlan {
  const itemIds = new Set(vault.items.map((i) => i.id));
  const byContent = new Map(vault.items.map((i) => [contentKey(i), i.id]));
  const collectionIds = new Set(vault.collections.map((c) => c.id));
  const byName = new Map(vault.collections.map((c) => [c.name, c.id]));
  const errors = [...parsed.errors];

  if (!errors.length) {
    const importedIds = new Set(parsed.items.map((i) => i.id));
    for (const c of parsed.collections) {
      for (const id of c.itemIds) {
        if (!importedIds.has(id) && !itemIds.has(id)) {
          errors.push({
            where: `Setlist “${c.name}”`,
            field: "itemIds",
            message: `Item “${id}” is neither in this file nor in your vault`,
          });
        }
      }
    }
  }

  // Records without an id are matched by content or name, so a hand-made file can be
  // imported twice without creating duplicates, within the vault or within the file.
  const seen = new Set<string>();
  const items = parsed.items.flatMap((data): Planned<ImportItem>[] => {
    if (data.id) return [{ data, existingId: itemIds.has(data.id) ? data.id : null }];
    const key = contentKey(data);
    if (seen.has(key)) return [];
    seen.add(key);
    return [{ data, existingId: byContent.get(key) ?? null }];
  });
  return {
    errors: errors.slice(0, 100),
    items,
    collections: parsed.collections.map((data) => ({
      data,
      existingId: data.id
        ? collectionIds.has(data.id)
          ? data.id
          : null
        : (byName.get(data.name) ?? null),
    })),
  };
}

export function tally(list: { existingId: string | null }[]) {
  const existing = list.filter((x) => x.existingId).length;
  return { created: list.length - existing, existing };
}

export type ImportPreview = {
  errors: ImportError[];
  items: { created: number; existing: number };
  collections: { created: number; existing: number };
  sample: { name: string; format: Format; status: Status; isNew: boolean }[];
};

export function toPreview({ errors, items, collections }: ImportPlan): ImportPreview {
  return {
    errors,
    items: tally(items),
    collections: tally(collections),
    sample: items.slice(0, 8).map(({ data, existingId }) => ({
      name: itemName(data),
      format: data.format,
      status: data.status,
      isNew: !existingId,
    })),
  };
}
