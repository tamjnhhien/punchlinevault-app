import { cleanUp, expect, open, stat, test, withDb } from "./helpers";

test.beforeEach(cleanUp);
test.afterEach(cleanUp);

test("case 4: setlist running time and dashboard totals add up", async ({ page }) => {
  await open(page, "/");
  const before = { items: await stat(page, "In the vault"), laughs: await stat(page, "Laughs") };
  await withDb((db) =>
    db.query(
      `INSERT INTO "HumorItem" (id, format, setup, laughs, "durationSec", "updatedAt")
       VALUES ('example-e2e-1', 'ONE_LINER', 'E2E first', 4, 45, now()),
              ('example-e2e-2', 'ONE_LINER', 'E2E second', 6, 90, now())`,
    ),
  );

  await open(page, "/setlists");
  await page.getByRole("button", { name: "New setlist" }).click();
  await page.getByLabel("Name").fill("E2E Two minutes");
  await page.getByLabel("Target length in minutes").fill("2");
  await page.getByRole("button", { name: "Create setlist" }).click();
  await expect(page.getByText("This setlist is empty")).toBeVisible();

  await page.getByRole("button", { name: "Add items" }).first().click();
  const picker = page.getByRole("dialog", { name: "Add items" });
  await picker.getByRole("searchbox").fill("E2E");
  await picker.getByRole("checkbox", { name: /E2E first/ }).check();
  await picker.getByRole("checkbox", { name: /E2E second/ }).check();
  await picker.getByRole("button", { name: "Add 2 items" }).click();

  const main = page.getByRole("main");
  await expect(main.getByText("2m 15s of 2m")).toBeVisible();
  await expect(main.getByText("15s over the light")).toBeVisible();

  await page.getByRole("button", { name: "Move E2E second up" }).click();
  await expect(main.locator("ol li").first()).toContainText("E2E second");
  await expect
    .poll(() =>
      withDb(async (db) => {
        const { rows } = await db.query(
          `SELECT "itemId" FROM "CollectionItem" WHERE "itemId" LIKE 'example-e2e-%' ORDER BY position`,
        );
        return rows.map((r) => r.itemId);
      }),
    )
    .toEqual(["example-e2e-2", "example-e2e-1"]);

  await open(page, "/");
  expect(await stat(page, "In the vault")).toBe(before.items + 2);
  expect(await stat(page, "Laughs")).toBe(before.laughs + 10);
  await expect(page.getByText("E2E Two minutes")).toBeVisible();
});
