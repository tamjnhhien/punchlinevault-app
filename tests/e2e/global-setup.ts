import { cleanUp, withDb } from "./helpers";

export default async function globalSetup() {
  if (!process.env.DATABASE_URL) {
    throw new Error("Set DATABASE_URL first. See “Tests” in README.md.");
  }
  await cleanUp();
  const { rows } = await withDb((db) => db.query(`SELECT 1 FROM "HumorItem" WHERE id = 'seed-earnest'`));
  if (!rows.length) throw new Error("Sample content is missing. Run `npm run db:seed` first.");
}
