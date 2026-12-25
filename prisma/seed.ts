import "dotenv/config";
import { db } from "../src/server/db";
import { seedIfEmpty } from "../src/server/seed";

async function main() {
  // Deploys pass this flag so that a vault someone emptied on purpose stays empty.
  if (process.argv.includes("--first-run-only") && (await db.activityLog.count())) {
    console.log("Vault already in use, sample content skipped.");
    return;
  }
  const added = await seedIfEmpty(db);
  console.log(added ? `Added ${added} sample items.` : "Vault is not empty, nothing added.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
