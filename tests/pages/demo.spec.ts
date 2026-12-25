import { readFile } from "node:fs/promises";
import { expect, open, stat, test, vaultRow } from "../e2e/helpers";

test("loads every page and its assets under the base path", async ({ page, request }) => {
  await open(page, "./");
  expect(await stat(page, "In the vault")).toBeGreaterThanOrEqual(20);
  for (const path of ["vault/", "setlists/", "settings/", "vault/item/?id=seed-ke-xe", "setlists/set/?id=seed-open-mic"]) {
    await open(page, path);
    await expect(page.getByRole("heading", { level: 1 })).toBeAttached();
  }
  for (const rel of ["manifest", "icon", "apple-touch-icon"]) {
    const href = await page.locator(`link[rel="${rel}"]`).first().getAttribute("href");
    const asset = await request.get(new URL(href!, page.url()).href);
    expect(asset.status(), `${rel}: ${href}`).toBe(200);
  }
});

test("adds, laughs, edits and deletes, all kept after a reload", async ({ page }) => {
  await open(page, "vault/");
  await page.keyboard.press("n");
  const dialog = page.getByRole("dialog", { name: "Add to the vault" });
  await dialog.getByLabel("Setup").fill("My demo has no server.");
  await dialog.getByLabel("Punchline").fill("Nobody is coming to take your order.");
  await dialog.getByRole("button", { name: "Add", exact: true }).click();

  const row = vaultRow(page, "My demo has no server.");
  const laugh = row.getByRole("button", { name: /\+1 Laugh/ });
  await laugh.click();
  await laugh.click();
  await expect(laugh).toHaveAccessibleName("+1 Laugh, 2 so far");
  await page.reload();
  await expect(laugh).toHaveAccessibleName("+1 Laugh, 2 so far");

  await row.getByRole("link").first().click();
  await expect(page).toHaveURL(/\/vault\/item\/\?id=/);
  await page.getByLabel("Title").fill("No server");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("button", { name: "Save" })).toBeDisabled();
  await page.reload();
  await expect(page.getByLabel("Title")).toHaveValue("No server");
  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/\/vault\/$/);
  await expect(row).toHaveCount(0);
});

test("palette, shuffle and setlists work", async ({ page }) => {
  await open(page, "./");
  await page.keyboard.press("Control+k");
  await page.getByPlaceholder("Search jokes, authors, tags or commands").fill("bierce");
  await page.getByRole("option", { name: /Bore, n\./ }).click();
  await expect(page).toHaveURL(/id=seed-bore$/);

  await page.keyboard.press("r");
  const line = page.locator("article [data-revealed]");
  await expect(line).toHaveAttribute("data-revealed", "false");
  await page.keyboard.press("Space");
  await expect(line).toHaveAttribute("data-revealed", "true");
  await page.keyboard.press("Escape");

  await open(page, "setlists/");
  await page.getByRole("button", { name: "New setlist" }).click();
  await page.getByLabel("Name").fill("Demo set");
  await page.getByRole("button", { name: "Create setlist" }).click();
  await page.getByRole("button", { name: "Add items" }).first().click();
  const picker = page.getByRole("dialog", { name: "Add items" });
  await picker.getByRole("checkbox").nth(0).check();
  await picker.getByRole("checkbox").nth(1).check();
  await picker.getByRole("button", { name: "Add 2 items" }).click();
  const rows = page.getByRole("main").locator("ol li");
  await expect(rows).toHaveCount(2);
  const second = await rows.nth(1).getByRole("link").locator("span").first().innerText();
  await rows.nth(1).getByRole("button", { name: /up$/ }).click();
  await expect(rows.first()).toContainText(second);
  await page.reload();
  await expect(rows.first()).toContainText(second);
});

test("exports and imports files", async ({ page }) => {
  await open(page, "settings/");
  await page.getByLabel("File to import").setInputFiles("examples/sample-jokes.json");
  await page.getByRole("button", { name: "Import 6 records" }).click();
  await expect(page.getByText("Imported 6 records")).toBeVisible();

  const files: Record<string, string> = {};
  for (const name of ["Export JSON", "Export CSV"]) {
    const pending = page.waitForEvent("download");
    await page.getByRole("link", { name }).click();
    files[name] = await readFile(await (await pending).path(), "utf8");
  }
  expect(JSON.parse(files["Export JSON"]).items.some((i: { id: string }) => i.id === "example-wifi")).toBe(true);
  expect(files["Export CSV"]).toContain("Hàng xóm");

  await page.getByLabel("File to import").setInputFiles("examples/invalid-jokes.csv");
  await expect(page.getByRole("region", { name: "Import problems" })).toContainText("Row 5 (line 5)");
});

test("fits a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ["./", "vault/", "settings/"]) {
    await open(page, path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
});
