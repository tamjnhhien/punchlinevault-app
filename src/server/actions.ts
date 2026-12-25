"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { STATUSES, STATUS_LABEL, itemName, type HumorItemDTO } from "@/lib/humor";
import {
  collectionInputSchema,
  idSchema,
  itemInputSchema,
  type CollectionInput,
  type ItemInput,
} from "@/lib/schemas";
import { db } from "./db";
import { toDTO } from "./queries";
import { seedIfEmpty } from "./seed";

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; fields?: Record<string, string> };

/** An error whose message is meant for the person using the app. */
class UserError extends Error {}

async function run<T>(work: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    const data = await work();
    revalidatePath("/", "layout");
    return { ok: true, data };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const fields: Record<string, string> = {};
      for (const issue of error.issues) fields[String(issue.path[0])] ??= issue.message;
      return { ok: false, error: error.issues[0].message, fields };
    }
    if (error instanceof UserError) return { ok: false, error: error.message };
    if ((error as { code?: string }).code === "P2025") {
      return { ok: false, error: "That no longer exists. It may have been deleted elsewhere." };
    }
    console.error(error);
    return { ok: false, error: "The database did not respond. Nothing was saved, try again." };
  }
}

function toRow(input: ItemInput) {
  const { styles, tags, ...rest } = itemInputSchema.parse(input);
  return { ...rest, styles: styles.join(","), tags: [...new Set(tags)].join(",") };
}

export async function createItem(input: ItemInput): Promise<ActionResult<HumorItemDTO>> {
  return run(async () => {
    const item = await db.humorItem.create({ data: toRow(input) });
    const dto = toDTO(item);
    await db.activityLog.create({
      data: { type: "ITEM_CREATED", subject: itemName(dto), itemId: item.id },
    });
    return dto;
  });
}

export async function updateItem(
  id: string,
  input: ItemInput,
): Promise<ActionResult<HumorItemDTO>> {
  return run(async () => {
    const item = await db.humorItem.update({ where: { id: idSchema.parse(id) }, data: toRow(input) });
    const dto = toDTO(item);
    await db.activityLog.create({
      data: { type: "ITEM_UPDATED", subject: itemName(dto), itemId: item.id },
    });
    return dto;
  });
}

export async function setItemStatus(id: string, status: string): Promise<ActionResult<null>> {
  return run(async () => {
    const next = z.enum(STATUSES).parse(status);
    const item = await db.humorItem.update({
      where: { id: idSchema.parse(id) },
      data: { status: next },
    });
    await db.activityLog.create({
      data: {
        type: "STATUS_CHANGED",
        subject: itemName(item),
        detail: STATUS_LABEL[next],
        itemId: item.id,
      },
    });
    return null;
  });
}

export async function deleteItem(id: string): Promise<ActionResult<null>> {
  return run(async () => {
    const item = await db.humorItem.delete({ where: { id: idSchema.parse(id) } });
    await db.activityLog.create({ data: { type: "ITEM_DELETED", subject: itemName(item) } });
    return null;
  });
}

const LAUGH_WINDOW_MS = 10 * 60_000;

export async function addLaugh(id: string): Promise<ActionResult<number>> {
  return run(async () => {
    const item = await db.humorItem.update({
      where: { id: idSchema.parse(id) },
      data: { laughs: { increment: 1 } },
    });
    // Fold a burst of laughs into one activity entry.
    const latest = await db.activityLog.findFirst({ orderBy: { createdAt: "desc" } });
    if (
      latest?.type === "LAUGHED" &&
      latest.itemId === item.id &&
      Date.now() - latest.createdAt.getTime() < LAUGH_WINDOW_MS
    ) {
      await db.activityLog.update({
        where: { id: latest.id },
        data: { count: { increment: 1 }, createdAt: new Date() },
      });
    } else {
      await db.activityLog.create({
        data: { type: "LAUGHED", subject: itemName(item), itemId: item.id },
      });
    }
    return item.laughs;
  });
}

export async function createCollection(
  input: CollectionInput,
): Promise<ActionResult<{ id: string; name: string }>> {
  return run(async () => {
    const c = await db.collection.create({ data: collectionInputSchema.parse(input) });
    await db.activityLog.create({
      data: { type: "COLLECTION_CREATED", subject: c.name, collectionId: c.id },
    });
    return { id: c.id, name: c.name };
  });
}

export async function updateCollection(
  id: string,
  input: CollectionInput,
): Promise<ActionResult<null>> {
  return run(async () => {
    const c = await db.collection.update({
      where: { id: idSchema.parse(id) },
      data: collectionInputSchema.parse(input),
    });
    await db.activityLog.create({
      data: { type: "COLLECTION_UPDATED", subject: c.name, collectionId: c.id },
    });
    return null;
  });
}

export async function deleteCollection(id: string): Promise<ActionResult<null>> {
  return run(async () => {
    const c = await db.collection.delete({ where: { id: idSchema.parse(id) } });
    await db.activityLog.create({ data: { type: "COLLECTION_DELETED", subject: c.name } });
    return null;
  });
}

export async function addToCollection(
  collectionId: string,
  itemIds: string[],
): Promise<ActionResult<number>> {
  return run(async () => {
    const wanted = z.array(idSchema).min(1).max(500).parse(itemIds);
    const cid = idSchema.parse(collectionId);
    return db.$transaction(async (tx) => {
      const collection = await tx.collection.findUnique({
        where: { id: cid },
        include: { items: { orderBy: { position: "asc" } } },
      });
      if (!collection) throw new UserError("That setlist no longer exists.");
      const present = new Set(collection.items.map((i) => i.itemId));
      const existing = await tx.humorItem.findMany({
        where: { id: { in: wanted } },
        select: { id: true },
      });
      const valid = new Set(existing.map((i) => i.id));
      const fresh = [...new Set(wanted)].filter((id) => valid.has(id) && !present.has(id));
      const start = (collection.items.at(-1)?.position ?? -1) + 1;
      await tx.collectionItem.createMany({
        data: fresh.map((itemId, i) => ({ collectionId: cid, itemId, position: start + i })),
      });
      return fresh.length;
    });
  });
}

export async function removeFromCollection(
  collectionId: string,
  itemId: string,
): Promise<ActionResult<null>> {
  return run(async () => {
    await db.collectionItem.deleteMany({
      where: { collectionId: idSchema.parse(collectionId), itemId: idSchema.parse(itemId) },
    });
    return null;
  });
}

export async function reorderCollection(
  collectionId: string,
  itemIds: string[],
): Promise<ActionResult<null>> {
  return run(async () => {
    const cid = idSchema.parse(collectionId);
    const order = z.array(idSchema).max(5000).parse(itemIds);
    const current = await db.collectionItem.findMany({ where: { collectionId: cid } });
    const byItem = new Map(current.map((c) => [c.itemId, c]));
    if (order.length !== current.length || new Set(order.filter((i) => byItem.has(i))).size !== current.length) {
      throw new UserError("This setlist changed somewhere else. Reload to get the latest order.");
    }
    await db.$transaction(
      order.flatMap((itemId, position) => {
        const link = byItem.get(itemId)!;
        return link.position === position
          ? []
          : [db.collectionItem.update({ where: { id: link.id }, data: { position } })];
      }),
    );
    return null;
  });
}

export async function loadSampleContent(): Promise<ActionResult<number>> {
  return run(() => seedIfEmpty(db));
}
