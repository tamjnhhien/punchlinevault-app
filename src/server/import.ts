import "server-only";
import { itemName, type HumorItemDTO } from "@/lib/humor";
import {
  parseCsv,
  parseJson,
  type ImportError,
  type ParsedImport,
} from "@/lib/portability";
import type { ImportCollection, ImportItem } from "@/lib/schemas";
import { db } from "./db";

/** What to do with records that are already in the vault. */
export type OnExisting = "skip" | "update";

export type ImportPreview = {
  errors: ImportError[];
  items: { created: number; existing: number };
  collections: { created: number; existing: number };
  sample: {
    name: string;
    format: HumorItemDTO["format"];
    status: HumorItemDTO["status"];
    isNew: boolean;
  }[];
};

const BATCH = 500;

/** Items without an id are matched by content, so importing a hand-made file twice is harmless. */
const contentKey = (i: { format: string; setup: string; punchline: string }) =>
  JSON.stringify([i.format, i.setup, i.punchline]);

type Plan = {
  parsed: ParsedImport;
  items: { data: ImportItem; existingId: string | null }[];
  collections: { data: ImportCollection; existingId: string | null }[];
};

async function plan(kind: "json" | "csv", content: string): Promise<Plan> {
  const parsed = kind === "json" ? parseJson(content) : parseCsv(content);
  const [items, collections] = await Promise.all([
    db.humorItem.findMany({ select: { id: true, format: true, setup: true, punchline: true } }),
    db.collection.findMany({ select: { id: true, name: true } }),
  ]);
  const itemIds = new Set(items.map((i) => i.id));
  const byContent = new Map(items.map((i) => [contentKey(i), i.id]));
  const collectionIds = new Set(collections.map((c) => c.id));
  const byName = new Map(collections.map((c) => [c.name, c.id]));

  const importedIds = new Set(parsed.items.map((i) => i.id));
  if (!parsed.errors.length) {
    for (const c of parsed.collections) {
      for (const id of c.itemIds) {
        if (!importedIds.has(id) && !itemIds.has(id)) {
          parsed.errors.push({
            where: `Setlist “${c.name}”`,
            field: "itemIds",
            message: `Item “${id}” is neither in this file nor in your vault`,
          });
        }
      }
    }
    parsed.errors.splice(100);
  }

  return {
    parsed,
    items: parsed.items.map((data) => ({
      data,
      existingId: data.id
        ? itemIds.has(data.id)
          ? data.id
          : null
        : (byContent.get(contentKey(data)) ?? null),
    })),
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

const tally = (list: { existingId: string | null }[]) => ({
  created: list.filter((x) => !x.existingId).length,
  existing: list.filter((x) => x.existingId).length,
});

export async function previewImport(
  kind: "json" | "csv",
  content: string,
): Promise<ImportPreview> {
  const { parsed, items, collections } = await plan(kind, content);
  return {
    errors: parsed.errors,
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

function itemRow({ id: _id, styles, tags, ...rest }: ImportItem) {
  return { ...rest, styles: styles.join(","), tags: [...new Set(tags)].join(",") };
}

/** Writes everything in one transaction. Returns the errors untouched if there are any. */
export async function commitImport(
  kind: "json" | "csv",
  content: string,
  onExisting: OnExisting,
): Promise<{ errors: ImportError[]; written: number }> {
  const { parsed, items, collections } = await plan(kind, content);
  if (parsed.errors.length) return { errors: parsed.errors, written: 0 };

  const newItems = items.filter((i) => !i.existingId);
  const oldItems = onExisting === "update" ? items.filter((i) => i.existingId) : [];
  const lists = collections
    .filter((c) => !c.existingId || onExisting === "update")
    .map((c) => ({ ...c, id: c.existingId ?? c.data.id ?? crypto.randomUUID() }));

  const links = lists.flatMap(({ id, data }) =>
    [...new Set(data.itemIds)].map((itemId, position) => ({ collectionId: id, itemId, position })),
  );
  const chunks = <T>(list: T[]) =>
    Array.from({ length: Math.ceil(list.length / BATCH) }, (_, i) =>
      list.slice(i * BATCH, (i + 1) * BATCH),
    );

  await db.$transaction([
    ...chunks(newItems).map((part) =>
      db.humorItem.createMany({ data: part.map(({ data }) => ({ id: data.id, ...itemRow(data) })) }),
    ),
    ...oldItems.map(({ data, existingId }) =>
      db.humorItem.update({ where: { id: existingId! }, data: itemRow(data) }),
    ),
    ...lists.map(({ id, data, existingId }) => {
      const row = {
        name: data.name,
        description: data.description,
        targetSec: data.targetSec,
        createdAt: data.createdAt,
      };
      return existingId
        ? db.collection.update({ where: { id }, data: row })
        : db.collection.create({ data: { id, ...row } });
    }),
    ...(lists.length
      ? [db.collectionItem.deleteMany({ where: { collectionId: { in: lists.map((l) => l.id) } } })]
      : []),
    ...chunks(links).map((part) => db.collectionItem.createMany({ data: part })),
    db.activityLog.create({
      data: {
        type: "IMPORTED",
        subject: kind === "json" ? "JSON file" : "CSV file",
        detail: `${newItems.length + oldItems.length} items, ${lists.length} setlists`,
      },
    }),
  ]);
  return { errors: [], written: newItems.length + oldItems.length + lists.length };
}
