// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as actions from "@/demo/actions";
import * as api from "@/demo/api";
import { readVault } from "@/demo/store";

// Compile-time check: the build swaps these modules, so their signatures must match.
actions satisfies typeof import("@/server/actions");
api satisfies typeof import("@/lib/api");

const input = { format: "ONE_LINER", setup: "Setup" } as const;

describe("browser storage", () => {
  beforeEach(() => vi.restoreAllMocks());

  it("starts with samples and records changes in the activity list", async () => {
    expect(readVault().items.length).toBeGreaterThanOrEqual(20);
    const created = await actions.createItem(input);
    if (!created.ok) throw new Error(created.error);
    await actions.addLaugh(created.data.id);
    expect(await actions.addLaugh(created.data.id)).toEqual({ ok: true, data: 2 });
    expect(readVault().activity[0]).toMatchObject({ type: "LAUGHED", count: 2 });
  });

  it("validates like the server", async () => {
    expect(await actions.createItem({ ...input, setup: " " })).toMatchObject({
      ok: false,
      fields: { setup: "Write a setup first" },
    });
    expect(await actions.deleteItem("nope")).toMatchObject({ ok: false });
  });

  it("removes a deleted item from setlists", async () => {
    await actions.deleteItem("seed-password");
    expect(readVault().collections.flatMap((c) => c.itemIds)).not.toContain("seed-password");
  });

  it("keeps the vault as it was when storage is full", async () => {
    const before = readVault();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    expect(await actions.createItem(input)).toMatchObject({ ok: false });
    expect(readVault()).toBe(before);
  });
});
