import { expect, test as base, type Page } from "@playwright/test";
import { Client } from "pg";

/** Everything the tests create carries this prefix or comes from examples/. */
export const PREFIX = "E2E";

export async function withDb<T>(work: (client: Client) => Promise<T>) {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    return await work(client);
  } finally {
    await client.end();
  }
}

/** Removes only what these tests made, so they are safe on a development database. */
export function cleanUp() {
  return withDb(async (db) => {
    await db.query(`DELETE FROM "Collection" WHERE id LIKE 'example-%' OR name LIKE '${PREFIX}%'`);
    await db.query(
      `DELETE FROM "HumorItem" WHERE id LIKE 'example-%' OR title LIKE '${PREFIX}%' OR setup LIKE '%${PREFIX}%'`,
    );
    await db.query(`DELETE FROM "ActivityLog" WHERE subject LIKE '%${PREFIX}%'`);
  });
}

/** Fails any test whose page logs an error, which includes hydration mismatches. */
export const test = base.extend<{ failOnPageErrors: void }>({
  failOnPageErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      await use();
      expect(errors, "console and page errors").toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

/** Waits for hydration too, so that keyboard shortcuts are listening. */
export async function open(page: Page, path: string) {
  await page.goto(path, { waitUntil: "networkidle" });
}

export const vaultRow = (page: Page, text: string) =>
  page.getByRole("main").getByRole("listitem").filter({ hasText: text });

export async function stat(page: Page, label: string) {
  const value = page.locator("dl > div", { hasText: label }).locator("dd > span").first();
  return Number((await value.innerText()).replace(/,/g, ""));
}
