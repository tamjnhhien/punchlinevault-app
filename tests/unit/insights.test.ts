import { describe, expect, it } from "vitest";
import { NO_FILTERS } from "@/lib/humor";
import { drawItem, summarize } from "@/lib/insights";
import { makeItem } from "./factory";

const items = [
  makeItem({ id: "a", laughs: 5, laughScore: 9, styles: ["Dry", "Tech"], status: "STAGE_READY" }),
  makeItem({ id: "b", laughs: 0, laughScore: null, styles: ["Dry"] }),
  makeItem({ id: "c", laughs: 8, laughScore: 6, format: "MEME_CAPTION" }),
];

describe("dashboard summary", () => {
  it("averages only scored items and counts each style", () => {
    const s = summarize(items);
    expect(s).toMatchObject({ total: 3, laughs: 13, averageScore: 7.5, scoredCount: 2 });
    expect(s.byStyle.find((x) => x.key === "Dry")?.count).toBe(2);
    expect(s.byFormat.find((x) => x.key === "MEME_CAPTION")?.count).toBe(1);
    expect(s.byStatus.find((x) => x.key === "STAGE_READY")?.count).toBe(1);
  });
  it("ranks by laughs and leaves out items without any", () => {
    expect(summarize(items).top.map((t) => t.id)).toEqual(["c", "a"]);
  });
  it("handles an empty vault", () => {
    expect(summarize([])).toMatchObject({ total: 0, averageScore: null, top: [] });
  });
});

describe("shuffle", () => {
  const draw = (seen: string[], filters = NO_FILTERS, random = Math.random) =>
    drawItem(items, filters, seen, random);

  it("respects the filters", () => {
    expect(draw([], { ...NO_FILTERS, format: "MEME_CAPTION" })).toMatchObject({
      item: { id: "c" },
      poolSize: 1,
    });
    expect(draw([], { ...NO_FILTERS, status: "ARCHIVED" })).toEqual({ item: null, poolSize: 0 });
  });
  it("shows everything once before repeating", () => {
    const seen: string[] = [];
    for (let i = 0; i < 3; i++) seen.push(draw(seen).item!.id);
    expect(new Set(seen).size).toBe(3);
  });
  it("never repeats back to back, and reaches both ends of the pool", () => {
    for (const r of [0, 0.5, 0.999]) expect(draw(["a", "b", "c"], NO_FILTERS, () => r).item?.id).not.toBe("c");
    expect(draw([], NO_FILTERS, () => 0).item?.id).toBe("a");
    expect(draw([], NO_FILTERS, () => 0.999).item?.id).toBe("c");
  });
});
