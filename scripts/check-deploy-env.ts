import { isPostgresUrl } from "../src/lib/database-url";

if (!isPostgresUrl(process.env.DATABASE_URL ?? "")) {
  console.error(
    "DATABASE_URL must be a postgres:// or postgresql:// URL.\n" +
      "In Vercel, open the project's Storage tab, connect a Postgres database (for example Neon), then redeploy.",
  );
  process.exit(1);
}
