import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { planImport, tally, type VaultSnapshot } from "@/lib/import-plan";
import { parseCsv, parseJson, toCsv } from "@/lib/portability";
import { makeItem } from "./factory";

const empty: VaultSnapshot = { items: [], collections: [] };
const example = (name: string) => readFileSync(`examples/${name}`, "utf8");

describe("dry run", () => {
  it("separates new records from existing ones by id", () => {
    const parsed = parseJson(example("sample-jokes.json"));
    expect(parsed.errors).toEqual([]);
    const first = planImport(parsed, empty);
    expect(tally(first.items)).toEqual({ created: 5, existing: 0 });
    expect(tally(first.collections)).toEqual({ created: 1, existing: 0 });

    const again = planImport(parsed, {
      items: parsed.items.map((i) => ({ ...i, id: i.id! })),
      collections: [{ id: "example-set", name: "Renamed since" }],
    });
    expect(tally(again.items)).toEqual({ created: 0, existing: 5 });
    expect(tally(again.collections)).toEqual({ created: 0, existing: 1 });
  });

  it("matches records without an id by content, in the vault and within the file", () => {
    const parsed = parseCsv("format,setup,punchline\nONE_LINER,a,b\nONE_LINER,a,b\nONE_LINER,a,c");
    const plan = planImport(parsed, {
      items: [{ id: "x", format: "ONE_LINER", setup: "a", punchline: "c" }],
      collections: [],
    });
    expect(tally(plan.items)).toEqual({ created: 1, existing: 1 });
    expect(plan.items[1].existingId).toBe("x");
  });

  it("reports setlists that point at missing items", () => {
    const parsed = parseJson('{"collections":[{"name":"Set","itemIds":["ghost","here"]}]}');
    const plan = planImport(parsed, {
      items: [{ id: "here", format: "ONE_LINER", setup: "", punchline: "" }],
      collections: [],
    });
    expect(plan.errors).toHaveLength(1);
    expect(plan.errors[0].message).toContain("ghost");
  });
});

describe("example files", () => {
  it("sample-jokes.csv keeps commas, quotes, line breaks and Vietnamese", () => {
    const { items, errors } = parseCsv(example("sample-jokes.csv"));
    expect(errors).toEqual([]);
    expect(items).toHaveLength(4);
    expect(items[0].setup).toContain("denial, bargaining, and cake");
    expect(items[1].punchline).toBe('The owner replied, "Thank you.\nWe have never been called that before."');
    expect(items[2].setup).toBe('Mẹ hỏi: "Bao giờ con lấy vợ?"');
  });

  it("invalid-jokes.csv names each broken row and column", () => {
    const { errors } = parseCsv(example("invalid-jokes.csv"));
    expect(errors.map((e) => [e.where, e.field])).toEqual([
      ["Row 3 (line 3)", "setup"],
      ["Row 4 (line 4)", "format"],
      ["Row 5 (line 5)", "laughScore"],
      ["Row 6 (line 6)", "laughScore"],
    ]);
  });

  it("formula payloads are kept as text and disarmed on export", () => {
    const { items } = parseCsv(example("invalid-jokes.csv"));
    const payloads = items.filter((i) => i.id?.startsWith("bad-formula"));
    expect(payloads).toHaveLength(3);
    const csv = toCsv({
      items: payloads.map((p) =>
        makeItem({ id: p.id, setup: p.setup, punchline: p.punchline, author: p.author }),
      ),
      collections: [],
    });
    expect(csv).toContain(",'=CMD|' /C calc'!A0,");
    expect(csv).toContain(`"'+SUM(1,2)"`);
    expect(csv).toContain(`"'@HYPERLINK(`);
  });
});
