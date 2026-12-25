import type { PrismaClient } from "@/generated/prisma/client";
import { SEED_COLLECTIONS, SEED_ITEMS } from "@/lib/seed-data";

const HOUR = 3_600_000;

/** Adds the sample content. Does nothing if any item already exists. */
export async function seedIfEmpty(db: PrismaClient): Promise<number> {
  if (await db.humorItem.count()) return 0;
  const now = Date.now();

  await db.$transaction([
    db.humorItem.createMany({
      data: SEED_ITEMS.map(({ key, styles, tags, ...item }, i) => ({
        ...item,
        id: `seed-${key}`,
        styles: styles.join(","),
        tags: tags.join(","),
        createdAt: new Date(now - (i + 1) * 5 * HOUR),
      })),
    }),
    // Sample setlists may survive if someone deleted every item but kept the lists.
    db.collection.deleteMany({
      where: { id: { in: SEED_COLLECTIONS.map((c) => `seed-${c.key}`) } },
    }),
    db.collection.createMany({
      data: SEED_COLLECTIONS.map(({ key, name, description, targetSec }, i) => ({
        id: `seed-${key}`,
        name,
        description,
        targetSec,
        createdAt: new Date(now - (i + 1) * HOUR),
      })),
    }),
    db.collectionItem.createMany({
      data: SEED_COLLECTIONS.flatMap((c) =>
        c.items.map((item, position) => ({
          collectionId: `seed-${c.key}`,
          itemId: `seed-${item}`,
          position,
        })),
      ),
    }),
    db.activityLog.create({
      data: {
        type: "IMPORTED",
        subject: "Sample content",
        detail: `${SEED_ITEMS.length} items, ${SEED_COLLECTIONS.length} setlists`,
      },
    }),
  ]);
  return SEED_ITEMS.length;
}
