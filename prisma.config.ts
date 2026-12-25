import "dotenv/config";
import { defineConfig } from "prisma/config";
import { databaseUrl, isPostgresUrl } from "./src/lib/database-url";

const url = databaseUrl();
const postgres = isPostgresUrl(url);

export default defineConfig({
  schema: postgres ? "prisma/schema.prisma" : "prisma/sqlite/schema.prisma",
  migrations: {
    path: postgres ? "prisma/migrations" : "prisma/sqlite/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Migrations need a direct connection; poolers such as PgBouncer break them.
    url: postgres
      ? process.env.DIRECT_URL || process.env.DATABASE_URL_UNPOOLED || url
      : url,
  },
});
