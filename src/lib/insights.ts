import {
  FORMATS,
  STATUSES,
  STYLES,
  itemName,
  matchesFilters,
  type Filters,
  type HumorItemDTO,
} from "./humor";

export function summarize(items: HumorItemDTO[]) {
  const scores = items.flatMap((i) => (i.laughScore === null ? [] : [i.laughScore]));
  return {
    total: items.length,
    laughs: items.reduce((sum, i) => sum + i.laughs, 0),
    averageScore: scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null,
    scoredCount: scores.length,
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
  };
}

/** Picks a random match, avoiding `seen` while it can. `random` returns a value in [0, 1). */
export function drawItem(
  items: HumorItemDTO[],
  filters: Filters,
  seen: string[] = [],
  random: () => number = Math.random,
) {
  const pool = items.filter((i) => matchesFilters(i, filters));
  const unseen = pool.filter((i) => !seen.includes(i.id));
  // Everything has been shown: start over, but never repeat the last one back to back.
  const again = pool.length > 1 ? pool.filter((i) => i.id !== seen.at(-1)) : pool;
  const from = unseen.length ? unseen : again;
  return { item: from[Math.floor(random() * from.length)] ?? null, poolSize: pool.length };
}
