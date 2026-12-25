import "dotenv/config";
import { db } from "../src/server/db";
import { seedSamples } from "../src/server/seed";

async function main() {
  // Boots and deploys pass this flag, so samples you deleted do not come back on restart.
  if (process.argv.includes("--first-run-only") && (await db.activityLog.count())) {
    console.log("Vault already in use, sample content skipped.");
    return;
  }
  const added = await seedSamples(db);
  console.log(added ? `Added ${added} sample items.` : "Sample content is already there.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
