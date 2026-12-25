import { describe, expect, it } from "vitest";
import type { HumorItemDTO } from "@/lib/humor";
import { parseCsv, parseJson, toCsv, toJson, type VaultExport } from "@/lib/portability";

const item = (over: Partial<HumorItemDTO>): HumorItemDTO => ({
  id: "a",
  format: "STANDUP_BIT",
  status: "TESTING",
  title: "",
  setup: "Setup",
  punchline: "",
  callbacks: "",
  author: "",
  source: "",
  year: null,
  laughScore: null,
  laughs: 0,
  durationSec: null,
  styles: [],
  tags: [],
  notes: "",
  createdAt: "2026-01-02T03:04:05.000Z",
  updatedAt: "2026-01-02T03:04:05.000Z",
  ...over,
});

const vault: VaultExport = {
  items: [
    item({
      id: "tricky",
      title: 'He said "no", twice',
      setup: "Line one,\nline two; with 'quotes'\n\n  and tiếng Việt 😂",
      punchline: "=SUM(A1:A9)",
      callbacks: "-5 degrees\n@home",
      author: "'quoted",
      notes: "'=already guarded",
      year: 1999,
      laughScore: 10,
      laughs: 3,
      durationSec: 42,
      styles: ["Dry", "Tech"],
      tags: ["office", "clean set"],
    }),
    item({ id: "plain" }),
  ],
  collections: [
    {
      id: "c1",
      name: "+1 set, late",
      description: "Two\nlines",
      targetSec: 300,
      createdAt: "2026-01-01T00:00:00.000Z",
      itemIds: ["plain", "tricky"],
    },
    { id: "c2", name: "Empty", description: "", targetSec: null, createdAt: "2026-01-01T00:00:00.000Z", itemIds: [] },
  ],
};

describe("round trips", () => {
  it.each([
    ["JSON", () => parseJson(toJson(vault))],
    ["CSV", () => parseCsv(toCsv(vault))],
  ])("%s keeps every field", (_name, run) => {
    const parsed = run();
    expect(parsed.errors).toEqual([]);
    expect(parsed.items).toEqual(vault.items);
    expect(parsed.collections).toEqual(vault.collections);
  });

  it("disarms spreadsheet formulas", () => {
    expect(toCsv(vault)).toContain("'=SUM(A1:A9)");
  });
});

describe("CSV errors", () => {
  it("names the row, line and column, counting lines inside quoted cells", () => {
    const csv = 'format,setup,laughScore\r\nONE_LINER,"two\r\nlines",5\r\nONE_LINER,ok,eleven\r\nPOEM,ok,12\r\n';
    const { errors } = parseCsv(csv);
    expect(errors.map((e) => [e.where, e.field])).toEqual([
      ["Row 3 (line 4)", "laughScore"],
      ["Row 4 (line 5)", "format"],
      ["Row 4 (line 5)", "laughScore"],
    ]);
  });

  it("reports missing and unknown columns", () => {
    const { errors } = parseCsv("format,setpu\nONE_LINER,x");
    expect(errors.map((e) => [e.field, e.message])).toEqual([
      ["setpu", "Unknown column"],
      ["setup", "Required column is missing"],
    ]);
  });

  it("reports an unclosed quote and extra cells", () => {
    expect(parseCsv('format,setup\nONE_LINER,"oops').errors.length).toBeGreaterThan(0);
    expect(parseCsv("format,setup\nONE_LINER,a,b").errors[0].where).toBe("Row 2 (line 2)");
  });

  it("accepts friendly labels and a minimal header", () => {
    const { items, errors } = parseCsv("format,status,setup,styles\nStand-up bit,stage-ready,Hi,\"dry, #tech\"");
    expect(errors).toEqual([]);
    expect(items[0]).toMatchObject({ format: "STANDUP_BIT", status: "STAGE_READY", styles: ["Dry", "Tech"] });
  });

  it("rejects an empty file and duplicate ids", () => {
    expect(parseCsv("").errors).toHaveLength(1);
    expect(parseCsv("id,format,setup\nx,ONE_LINER,a\nx,ONE_LINER,b").errors[0].message).toContain("Row 2");
  });
});

describe("JSON errors", () => {
  it("points at the record and field", () => {
    const { errors } = parseJson('{"items":[{"format":"ONE_LINER","setup":"ok"},{"format":"ONE_LINER","setup":"","laughScore":11}]}');
    expect(errors.map((e) => [e.where, e.field])).toEqual([
      ["items[1]", "setup"],
      ["items[1]", "laughScore"],
    ]);
  });
  it("survives malformed input", () => {
    for (const bad of ["{", "null", "42", '{"x":1}', '{"items":{}}', '{"items":[null]}']) {
      expect(parseJson(bad).errors.length, bad).toBeGreaterThan(0);
    }
  });
});
