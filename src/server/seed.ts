import type { PrismaClient } from "@/generated/prisma/client";
import { itemName } from "@/lib/humor";
import { SEED_ACTIVITY, SEED_COLLECTIONS, SEED_ITEMS } from "@/lib/seed-data";

const HOUR = 3_600_000;

/**
 * Adds whatever sample content is missing and returns how many items were added.
 * Every row has a fixed id, so running it again neither duplicates rows nor overwrites edits.
 */
export async function seedSamples(db: PrismaClient): Promise<number> {
  const now = Date.now();
  const skipDuplicates = true;
  const names = new Map<string, string>([
    ...SEED_ITEMS.map((i) => [i.key, itemName({ title: i.title ?? "", setup: i.setup })] as const),
    ...SEED_COLLECTIONS.map((c) => [c.key, c.name] as const),
  ]);

  const [items] = await db.$transaction([
    db.humorItem.createMany({
      skipDuplicates,
      data: SEED_ITEMS.map(({ key, styles, tags, ...item }, i) => ({
        ...item,
        id: `seed-${key}`,
        styles: styles.join(","),
        tags: tags.join(","),
        createdAt: new Date(now - (i + 1) * 5 * HOUR),
      })),
    }),
    db.collection.createMany({
      skipDuplicates,
      data: SEED_COLLECTIONS.map(({ key, name, description, targetSec }, i) => ({
        id: `seed-${key}`,
        name,
        description,
        targetSec,
        createdAt: new Date(now - (i + 1) * HOUR),
      })),
    }),
    db.collectionItem.createMany({
      skipDuplicates,
      data: SEED_COLLECTIONS.flatMap((c) =>
        c.items.map((item, position) => ({
          collectionId: `seed-${c.key}`,
          itemId: `seed-${item}`,
          position,
        })),
      ),
    }),
    db.activityLog.createMany({
      skipDuplicates,
      data: SEED_ACTIVITY.map(({ on, type, detail, count, hoursAgo }, i) => ({
        id: `seed-activity-${i + 1}`,
        type,
        detail,
        count,
        subject: names.get(on)!,
        [type.startsWith("COLLECTION") ? "collectionId" : "itemId"]: `seed-${on}`,
        createdAt: new Date(now - hoursAgo * HOUR),
      })),
    }),
  ]);
  return items.count;
}
