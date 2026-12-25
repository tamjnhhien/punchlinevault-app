import { expect, open, test } from "./helpers";

test("case 6: the app fits a phone and works with one hand", async ({ page }) => {
  for (const path of ["/", "/vault", "/vault/seed-ke-xe", "/setlists", "/setlists/seed-open-mic", "/settings"]) {
    await open(page, path);
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth, path).toBeLessThanOrEqual(clientWidth);
  }

  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav).toBeInViewport();
  const targets = [...(await nav.getByRole("link").all()), ...(await nav.getByRole("button").all())];
  expect(targets).toHaveLength(5);
  for (const target of targets) {
    const box = (await target.boundingBox())!;
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  }
  await nav.getByRole("link", { name: "Vault" }).tap();
  await expect(page).toHaveURL(/\/vault$/);

  await nav.getByRole("button", { name: "Shuffle" }).tap();
  const card = page.getByRole("dialog", { name: "Shuffle" });
  const reveal = card.getByRole("button", { name: /^Reveal/ });
  await reveal.tap();
  await expect(card.locator("[data-revealed]")).toHaveAttribute("data-revealed", "true");
  const next = card.getByRole("button", { name: "Shuffle" });
  await expect(next).toBeInViewport();
  const setup = card.locator("article p").first();
  const before = await setup.innerText();
  await next.tap();
  await expect(setup).not.toHaveText(before);
  await card.getByRole("button", { name: "Close" }).tap();
  await expect(card).toHaveCount(0);
});
