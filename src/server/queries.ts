import "server-only";
import type { HumorItem } from "@/generated/prisma/client";
import {
  FORMATS,
  STATUSES,
  STYLES,
  itemName,
  splitList,
  type HumorItemDTO,
  type Style,
} from "@/lib/humor";
import type { VaultExport } from "@/lib/portability";
import { db } from "./db";

export function toDTO(item: HumorItem): HumorItemDTO {
  return {
    ...item,
    styles: splitList(item.styles).filter((s): s is Style =>
      (STYLES as readonly string[]).includes(s),
    ),
    tags: splitList(item.tags),
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  };
}

export async function getItems(): Promise<HumorItemDTO[]> {
  const items = await db.humorItem.findMany({ orderBy: { createdAt: "desc" } });
  return items.map(toDTO);
}

export async function getItem(id: string) {
  const item = await db.humorItem.findUnique({
    where: { id },
    include: { collections: { select: { collectionId: true } } },
  });
  if (!item) return null;
  const { collections, ...rest } = item;
  return { item: toDTO(rest), collectionIds: collections.map((c) => c.collectionId) };
}

export async function getCollectionNames() {
  return db.collection.findMany({
    select: { id: true, name: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function getCollections() {
  const collections = await db.collection.findMany({
    orderBy: { createdAt: "desc" },
    include: { items: { orderBy: { position: "asc" }, include: { item: true } } },
  });
  return collections.map(({ items, createdAt, updatedAt: _updatedAt, ...c }) => ({
    ...c,
    createdAt: createdAt.toISOString(),
    items: items.map((link) => toDTO(link.item)),
  }));
}
export type CollectionDTO = Awaited<ReturnType<typeof getCollections>>[number];

export async function getCollection(id: string): Promise<CollectionDTO | null> {
  const found = await db.collection.findUnique({
    where: { id },
    include: { items: { orderBy: { position: "asc" }, include: { item: true } } },
  });
  if (!found) return null;
  const { items, createdAt, updatedAt: _updatedAt, ...c } = found;
  return {
    ...c,
    createdAt: createdAt.toISOString(),
    items: items.map((link) => toDTO(link.item)),
  };
}

export async function getInsights() {
  const [items, collectionCount, activity] = await Promise.all([
    getItems(),
    db.collection.count(),
    db.activityLog.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
  ]);
  const scored = items.filter((i) => i.laughScore !== null);
  return {
    total: items.length,
    collectionCount,
    laughs: items.reduce((sum, i) => sum + i.laughs, 0),
    averageScore: scored.length
      ? scored.reduce((sum, i) => sum + (i.laughScore ?? 0), 0) / scored.length
      : null,
    scoredCount: scored.length,
    byStatus: STATUSES.map((key) => ({
      key,
      count: items.filter((i) => i.status === key).length,
    })),
    byFormat: FORMATS.map((key) => ({
      key,
      count: items.filter((i) => i.format === key).length,
    })),
    byStyle: STYLES.map((key) => ({
      key,
      count: items.filter((i) => i.styles.includes(key)).length,
    })),
    top: items
      .filter((i) => i.laughs > 0)
      .sort((a, b) => b.laughs - a.laughs)
      .slice(0, 5)
      .map((i) => ({ id: i.id, name: itemName(i), format: i.format, laughs: i.laughs })),
    activity: activity.map((a) => ({ ...a, createdAt: a.createdAt.toISOString() })),
  };
}
export type Insights = Awaited<ReturnType<typeof getInsights>>;

export async function getVaultExport(): Promise<VaultExport> {
  const [items, collections] = await Promise.all([
    getItems(),
    db.collection.findMany({
      orderBy: { createdAt: "desc" },
      include: { items: { orderBy: { position: "asc" }, select: { itemId: true } } },
    }),
  ]);
  return {
    items,
    collections: collections.map((c) => ({
      id: c.id,
      name: c.name,
      description: c.description,
      targetSec: c.targetSec,
      createdAt: c.createdAt.toISOString(),
      itemIds: c.items.map((i) => i.itemId),
    })),
  };
}
