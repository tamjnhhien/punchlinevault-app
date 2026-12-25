import { expect, open, stat, test } from "./helpers";

test("case 1: boots with sample content and a healthy database", async ({ page, request }) => {
  const health = await request.get("/api/health");
  expect(health.status()).toBe(200);
  expect(await health.json()).toEqual({ status: "ok", database: "up" });

  await open(page, "/");
  expect(await stat(page, "In the vault")).toBeGreaterThanOrEqual(20);
  await expect(page.getByRole("heading", { name: "Recent activity" })).toBeVisible();
  for (const path of ["/vault", "/setlists", "/vault/seed-ke-xe", "/setlists/seed-open-mic", "/settings"]) {
    await open(page, path);
    await expect(page.getByRole("heading", { level: 1 })).toBeAttached();
  }
});
