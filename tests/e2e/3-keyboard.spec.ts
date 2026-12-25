import { expect, open, test } from "./helpers";

test("case 3a: the palette finds items by author and tag", async ({ page }) => {
  await open(page, "/");
  await page.keyboard.press("Control+k");
  const input = page.getByPlaceholder("Search jokes, authors, tags or commands");
  await input.fill("bierce");
  await expect(page.getByRole("option", { name: /Bore, n\./ })).toBeVisible();
  await input.fill("tieng viet city");
  await page.getByRole("option", { name: /Kẹt xe Sài Gòn/ }).click();
  await expect(page).toHaveURL(/\/vault\/seed-ke-xe$/);
});

test("case 3b: R shuffles and Space reveals", async ({ page }) => {
  await open(page, "/");
  await page.keyboard.press("r");
  const punchline = page.locator("article [data-revealed]");
  await expect(punchline).toHaveAttribute("data-revealed", "false");
  await page.keyboard.press("Space");
  await expect(punchline).toHaveAttribute("data-revealed", "true");
  await page.keyboard.press("Space");
  await expect(punchline).toHaveAttribute("data-revealed", "false");

  // Space must reveal even while the Shuffle button has focus, not press it.
  const setup = page.locator("article p").first();
  const before = await setup.innerText();
  await page.getByRole("dialog").getByRole("button", { name: "Shuffle" }).click();
  await expect(setup).not.toHaveText(before);
  const drawn = await setup.innerText();
  await page.keyboard.press("Space");
  await expect(punchline).toHaveAttribute("data-revealed", "true");
  await expect(setup).toHaveText(drawn);
});

test("case 3c: Shift+D switches the theme and it is remembered", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await open(page, "/");
  const html = page.locator("html");
  await expect(html).toHaveClass(/light/);
  await page.keyboard.press("Shift+D");
  await expect(html).toHaveClass(/dark/);
  await page.reload();
  await expect(html).toHaveClass(/dark/);
});

test("case 3d: shortcuts stay quiet while typing", async ({ page }) => {
  await open(page, "/vault");
  const search = page.getByRole("searchbox", { name: "Search the vault" });
  await search.click();
  await page.keyboard.type("n r ?gd");
  await expect(search).toHaveValue("n r ?gd");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(/\/vault$/);
});
