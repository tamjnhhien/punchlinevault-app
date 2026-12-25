import { describe, expect, it } from "vitest";
import { NO_FILTERS, estimateDuration, formatDuration, matchesFilters, type HumorItemDTO } from "@/lib/humor";
import { SEED_ACTIVITY, SEED_COLLECTIONS, SEED_ITEMS } from "@/lib/seed-data";
import { itemInputSchema } from "@/lib/schemas";

const item = {
  title: "Cà phê sữa đá",
  setup: "I ordered coffee",
  punchline: "It ordered me back",
  callbacks: "",
  author: "Ann",
  source: "",
  format: "ONE_LINER",
  status: "IDEA",
  styles: ["Dry"],
  tags: ["food"],
} as unknown as HumorItemDTO;

describe("matchesFilters", () => {
  it("matches every word, in any field, ignoring accents and case", () => {
    expect(matchesFilters(item, { ...NO_FILTERS, query: "ca phe DA ann" })).toBe(true);
    expect(matchesFilters(item, { ...NO_FILTERS, query: "coffee tea" })).toBe(false);
  });
  it("combines filters", () => {
    expect(matchesFilters(item, { ...NO_FILTERS, status: "IDEA", style: "Dry" })).toBe(true);
    expect(matchesFilters(item, { ...NO_FILTERS, status: "IDEA", style: "Pun" })).toBe(false);
  });
});

describe("durations", () => {
  it("adds a pause for each laugh", () => {
    const setup = Array(25).fill("word").join(" ");
    expect(estimateDuration({ setup, punchline: "", callbacks: "" })).toBe(10);
    expect(estimateDuration({ setup, punchline: "one two three four five", callbacks: "" })).toBe(14);
  });
  it("formats", () => {
    expect([45, 60, 95, 3600, 4140].map(formatDuration)).toEqual(["45s", "1m", "1m 35s", "1h", "1h 9m"]);
  });
});

describe("sample content", () => {
  it("is varied enough for a demo", () => {
    expect(SEED_ITEMS.length).toBeGreaterThanOrEqual(20);
    expect(SEED_COLLECTIONS.length).toBeGreaterThanOrEqual(3);
    expect(SEED_ACTIVITY.length).toBeGreaterThanOrEqual(25);
    expect(new Set(SEED_ITEMS.map((i) => i.format)).size).toBe(5);
    expect(SEED_ITEMS.some((i) => i.setup.includes("\n") && i.punchline.includes("\n"))).toBe(true);
  });
  it("is valid and its setlists point at real items", () => {
    for (const { key, laughs: _laughs, ...seed } of SEED_ITEMS) {
      expect(itemInputSchema.safeParse(seed).success, key).toBe(true);
    }
    const keys = new Set(SEED_ITEMS.map((i) => i.key));
    expect(keys.size).toBe(SEED_ITEMS.length);
    const known = new Set([...keys, ...SEED_COLLECTIONS.map((c) => c.key)]);
    for (const a of SEED_ACTIVITY) expect(known.has(a.on), a.on).toBe(true);
    for (const c of SEED_COLLECTIONS) for (const i of c.items) expect(keys.has(i), i).toBe(true);
  });
});
