import { cleanUp, expect, open, test, vaultRow, withDb } from "./helpers";

test.beforeEach(cleanUp);

test("case 2: a new bit and its laughs survive a reload", async ({ page }) => {
  const setup = "E2E my landlord raised the rent.\nHe said the view improved.";
  await open(page, "/vault");
  await page.keyboard.press("n");
  const dialog = page.getByRole("dialog", { name: "Add to the vault" });
  await dialog.getByRole("button", { name: "Stand-up bit" }).click();
  await dialog.getByLabel("Setup").fill(setup);
  await dialog.getByLabel("Punchline").fill("They tore down his house.");
  await dialog.getByLabel("Title").fill("E2E Landlord");
  await dialog.getByRole("button", { name: "Add", exact: true }).click();

  const row = vaultRow(page, "E2E Landlord");
  await expect(row).toBeVisible();
  const laugh = row.getByRole("button", { name: /\+1 Laugh/ });
  await laugh.click();
  await laugh.click();
  await expect(laugh).toHaveAccessibleName("+1 Laugh, 2 so far");

  const stored = () =>
    withDb(async (db) => {
      const { rows } = await db.query(
        `SELECT format, setup, punchline, laughs FROM "HumorItem" WHERE title = 'E2E Landlord'`,
      );
      return rows;
    });
  await expect
    .poll(stored)
    .toEqual([{ format: "STANDUP_BIT", setup, punchline: "They tore down his house.", laughs: 2 }]);

  await page.reload();
  await expect(laugh).toHaveAccessibleName("+1 Laugh, 2 so far");

  await row.getByRole("button", { name: /More actions/ }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(row).toHaveCount(0);
  expect(await stored()).toEqual([]);
});
