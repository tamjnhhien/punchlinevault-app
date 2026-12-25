import { readFile } from "node:fs/promises";
import type { Page } from "@playwright/test";
import { cleanUp, expect, open, test, withDb } from "./helpers";

test.beforeEach(cleanUp);
test.afterEach(cleanUp);

async function download(page: Page, name: "Export JSON" | "Export CSV") {
  const pending = page.waitForEvent("download");
  await page.getByRole("link", { name }).click();
  return readFile(await (await pending).path(), "utf8");
}
const choose = (page: Page, file: string) =>
  page.getByLabel("File to import").setInputFiles(`examples/${file}`);

test("case 5a: exports disarm formulas and import back unchanged", async ({ page, request }) => {
  const formula = `=CMD|' /C calc'!A0 E2E`;
  await withDb((db) =>
    db.query(
      `INSERT INTO "HumorItem" (id, format, setup, punchline, "updatedAt")
       VALUES ('example-formula', 'ONE_LINER', $1, '+SUM(1,2)', now())`,
      [formula],
    ),
  );
  await open(page, "/settings");
  const json = JSON.parse(await download(page, "Export JSON"));
  expect(json.items.find((i: { id: string }) => i.id === "example-formula").setup).toBe(formula);

  const csv = await download(page, "Export CSV");
  expect(csv).toContain(`,'${formula},`);
  expect(csv).toContain(`"'+SUM(1,2)"`);
  expect(csv).not.toMatch(/(^|,)"?[=@]/m);

  const result = await request.post("/api/import", {
    data: { kind: "csv", content: csv, mode: "commit", onExisting: "update" },
  });
  expect(result.ok()).toBe(true);
  await page.reload({ waitUntil: "networkidle" });
  expect(JSON.parse(await download(page, "Export JSON")).items).toEqual(json.items);
});

test("case 5b: the sample files import through the preview", async ({ page }) => {
  await open(page, "/settings");
  const preview = page.getByRole("region", { name: "Import preview" });
  const count = () =>
    withDb(async (db) =>
      Number((await db.query(`SELECT count(*) FROM "HumorItem" WHERE id LIKE 'example-%'`)).rows[0].count),
    );

  await choose(page, "sample-jokes.json");
  await expect(preview).toContainText("Preview of sample-jokes.json");
  expect(await count(), "the preview writes nothing").toBe(0);
  await preview.getByRole("button", { name: "Import 6 records" }).click();
  await expect(page.getByText("Imported 6 records")).toBeVisible();
  expect(await count()).toBe(5);

  await choose(page, "sample-jokes.csv");
  await preview.getByRole("button", { name: "Import 4 records" }).click();
  await expect(page.getByText("Imported 4 records")).toBeVisible();
  expect(await count()).toBe(9);

  // The same file again: everything is recognised, nothing is duplicated.
  await choose(page, "sample-jokes.csv");
  await expect(preview.getByRole("button", { name: "Nothing to import" })).toBeDisabled();
});

test("case 5c: an invalid file is explained and changes nothing", async ({ page, request }) => {
  const vault = async () => (await request.get("/api/items")).json();
  const before = await vault();
  await open(page, "/settings");
  await choose(page, "invalid-jokes.csv");
  const report = page.getByRole("region", { name: "Import problems" });
  await expect(report).toContainText("4 problems in invalid-jokes.csv");
  for (const [row, column] of [
    ["Row 3 (line 3)", "setup"],
    ["Row 4 (line 4)", "format"],
    ["Row 5 (line 5)", "laughScore"],
    ["Row 6 (line 6)", "laughScore"],
  ]) {
    await expect(report.getByRole("listitem").filter({ hasText: row })).toContainText(column);
  }

  // Skipping the preview does not get around validation either.
  const content = await readFile("examples/invalid-jokes.csv", "utf8");
  const forced = await request.post("/api/import", { data: { kind: "csv", content, mode: "commit" } });
  expect(forced.status()).toBe(422);
  expect(await vault()).toEqual(before);
});
