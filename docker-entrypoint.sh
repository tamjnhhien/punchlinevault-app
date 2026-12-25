#!/bin/sh
# Waits for PostgreSQL, applies migrations, optionally seeds, then starts the server.
set -eu

if [ -z "${DATABASE_URL:-}" ]; then
  echo "DATABASE_URL is not set. Example: postgresql://user:password@host:5432/database" >&2
  exit 1
fi

echo "Waiting for PostgreSQL..."
node <<'JS'
const net = require("node:net");
let target;
try {
  target = new URL(
    process.env.DIRECT_URL || process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL,
  );
} catch {
  console.error("The database URL is not a valid URL.");
  process.exit(1);
}
const host = target.hostname.replace(/^\[|\]$/g, "");
const port = Number(target.port || 5432);
const deadline = Date.now() + Number(process.env.DB_WAIT_SECONDS || 60) * 1000;

(function attempt() {
  const socket = net.connect({ host, port, timeout: 3000 });
  const retry = () => {
    socket.destroy();
    if (Date.now() > deadline) {
      console.error(`PostgreSQL did not answer at ${host}:${port}.`);
      process.exit(1);
    }
    setTimeout(attempt, 1000);
  };
  socket.once("connect", () => process.exit(0));
  socket.once("timeout", retry);
  socket.once("error", retry);
})();
JS

echo "Applying migrations..."
(cd /migrator && ./node_modules/.bin/prisma migrate deploy)

if [ "${SEED_ON_BOOT:-false}" = "true" ]; then
  echo "Seeding..."
  (cd /migrator && node seed.mjs --first-run-only)
fi

exec "$@"
