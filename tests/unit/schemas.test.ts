import { describe, expect, it } from "vitest";
import { collectionInputSchema, importItemSchema, itemInputSchema } from "@/lib/schemas";

const base = { format: "ONE_LINER", setup: "A setup" };
const problems = (value: unknown) =>
  itemInputSchema.safeParse(value).error?.issues.map((i) => i.path.join("."));

describe("HumorItem", () => {
  it("fills in defaults", () => {
    expect(itemInputSchema.parse(base)).toMatchObject({
      status: "IDEA",
      punchline: "",
      laughScore: null,
      styles: [],
      tags: [],
    });
  });

  it.each([1, 10, null])("accepts a laugh score of %s", (laughScore) => {
    expect(problems({ ...base, laughScore })).toBeUndefined();
  });
  it.each([0, 11, -5, 99, 7.5, "8"])("rejects a laugh score of %s", (laughScore) => {
    expect(problems({ ...base, laughScore })).toEqual(["laughScore"]);
  });

  it("rejects a blank setup, unknown enums and tags with commas", () => {
    expect(problems({ ...base, setup: " \n " })).toEqual(["setup"]);
    expect(problems({ ...base, format: "POEM", status: "DONE" })).toEqual(["format", "status"]);
    expect(problems({ ...base, styles: ["Slapstick"], tags: ["a,b"] })).toEqual(["styles.0", "tags.0"]);
  });

  it("keeps line breaks and Vietnamese text", () => {
    const setup = "Dòng một\nDòng hai: “đủ dấu”";
    expect(itemInputSchema.parse({ ...base, setup }).setup).toBe(setup);
  });
});

describe("Collection", () => {
  it("needs a name and a sensible target", () => {
    expect(collectionInputSchema.safeParse({ name: "Open mic", targetSec: 300 }).success).toBe(true);
    expect(collectionInputSchema.safeParse({ name: "  " }).success).toBe(false);
    expect(collectionInputSchema.safeParse({ name: "x", targetSec: 0 }).success).toBe(false);
  });
});

describe("Import payload", () => {
  it("rejects unsafe ids, negative laughs and bad dates", () => {
    const result = importItemSchema.safeParse({
      ...base,
      id: "../etc",
      laughs: -1,
      createdAt: "yesterday",
    });
    expect(result.error?.issues.map((i) => i.path[0])).toEqual(["id", "laughs", "createdAt"]);
  });
});
