/** Runs the standalone build the way the Docker image does. */
import { cpSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const out = resolve(".next/standalone");
if (!existsSync(join(out, "server.js"))) {
  console.error("No build found. Run `npm run build` first.");
  process.exit(1);
}
cpSync(".next/static", join(out, ".next/static"), { recursive: true });
cpSync("public", join(out, "public"), { recursive: true });
if (existsSync(".env")) process.loadEnvFile(".env");
await import(pathToFileURL(join(out, "server.js")).href);
