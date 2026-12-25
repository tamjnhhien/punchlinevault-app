# PunchlineVault

[![CI](https://github.com/tamjnhhien/punchlinevault-app/actions/workflows/ci.yml/badge.svg)](https://github.com/tamjnhhien/punchlinevault-app/actions/workflows/ci.yml)
[![Deploy](https://github.com/tamjnhhien/punchlinevault-app/actions/workflows/deploy.yml/badge.svg)](https://github.com/tamjnhhien/punchlinevault-app/actions/workflows/deploy.yml)

**[Try the demo](https://tamjnhhien.github.io/punchlinevault-app/)**. It runs entirely in your browser and saves nothing elsewhere.

A place to write jokes, rehearse them, and put them in running order. Punchlines stay covered until you flip them, so you can test the timing as well as the words.

Built with Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui-style Radix components, Prisma, and PostgreSQL 16.

## Features

- **Vault and studio.** One-liners, stand-up bits with tags and callbacks, satire and sketches, meme captions, and comedy specials. Each has a status (Idea, Testing, Stage-ready, Archived), a laugh score from 1 to 10, styles, tags, an author and a source.
- **Covered punchlines.** The cover is as long as the line under it, and wipes off in reading order.
- **+1 Laugh.** Counts instantly, then syncs.
- **Command palette.** Search setups, punchlines, authors and tags (accents are ignored), filter, switch theme, or capture an idea.
- **Shuffle.** Draws a random item that matches your current filters, without repeats until all have been shown.
- **Setlists.** Order items, see when each one starts, compare the total with a target length, and rehearse in full screen.
- **Dashboard.** Totals, average score, breakdown by format and style, most laughs, recent activity.
- **Import and export.** JSON and CSV, with a preview before anything is written.
- **Light, dark and system themes**, a phone layout with bottom navigation, and an installable web app manifest.

## Run it with Docker

The only requirement is Docker. It works on Linux, macOS (Intel and Apple Silicon) and Windows with WSL2.

```bash
git clone https://github.com/tamjnhhien/punchlinevault-app.git
cd punchlinevault-app
docker compose up --build   # http://localhost:3000
```

This starts PostgreSQL 16, applies the migrations, adds sample content on the first run, and starts the app. Data lives in the `db-data` volume: `docker compose down` keeps it, and `docker compose down -v` deletes it.

| Variable | Default | Purpose |
| --- | --- | --- |
| `WEB_PORT` | `3000` | Port on your machine |
| `VAULT_PASSWORD` | none | Asks for a password before showing anything |
| `SEED_ON_BOOT` | `true` | Adds the sample content to a brand-new database |
| `POSTGRES_PASSWORD` | `punchline` | Set before the first start. Letters and digits only |

## Develop

Needs Node.js 20.19 or newer, and Docker for the database.

```bash
cp .env.example .env
npm install
npm run db:up    # PostgreSQL 16 on localhost:5455
npm run setup    # migrations and sample content
npm run dev      # http://localhost:3000
```

Any other PostgreSQL works too: put its URL in `.env` and skip `db:up`.

`npm run db:seed` can be run again at any time. It adds missing samples, and never duplicates or overwrites anything.

## Tests

```bash
npm run test:unit                 # Vitest: schemas, CSV/JSON, import plan, statistics, components
npx playwright install chromium   # once
npm run build && npm run test:e2e # Playwright: desktop and a 390x844 phone
npm run test:all                  # typecheck, lint, unit, build, end-to-end
```

The end-to-end tests need `DATABASE_URL` and the sample content (`npm run setup`). They run against the production build and delete only what they created, but a separate database is still the safer choice.

`examples/` holds files for trying the import by hand, which the tests use as well: `sample-jokes.json`, `sample-jokes.csv` and the deliberately broken `invalid-jokes.csv`.

## Deploy

### CI and CD

- **CI** (`ci.yml`) runs on pushes and pull requests to `main`: `quality` (schema, types, lint, unit tests), `e2e` (Playwright on PostgreSQL 16) and `docker-smoke` (builds for amd64 and arm64, then starts the Compose stack).
- **Deploy** (`deploy.yml`) runs after CI passes on `main`, on `v*` tags, or by hand. It publishes the image and, if configured, deploys to Vercel. Tags and manual runs do not wait for CI.

### GitHub Pages demo

`pages.yml` builds, tests and publishes a static version after CI passes on `main`. In the repository settings, **Pages > Source** must be **GitHub Actions**.

GitHub Pages cannot run a server or a database, so the demo keeps everything in the browser's `localStorage`: nothing is shared between devices or people, and clearing site data erases it. Use Docker or Vercel for the full app.

```bash
npm run build:pages && node scripts/serve-pages.mjs   # http://localhost:3200/punchlinevault-app/
npm run test:pages
```

Both versions share every component. The static build takes its routes from `*.demo.tsx` files and swaps `src/server/actions.ts` and `src/lib/api.ts` for the versions in `src/demo/`. A new server action therefore needs a counterpart there, which `npm run typecheck` enforces.

### Docker image

```bash
docker run -p 3000:3000 \
  -e DATABASE_URL="postgresql://user:password@host:5432/database" \
  -e VAULT_PASSWORD="choose-a-long-password" \
  ghcr.io/tamjnhhien/punchlinevault-app:latest
```

The container waits for the database, applies migrations, and then starts. `GET /api/health` returns 200 when the database answers and 503 when it does not. Add `SEED_ON_BOOT=true` for sample content. GitHub creates new packages as private: to allow anonymous pulls, open the package's settings and change its visibility.

### Vercel

1. Import the repository at [vercel.com/new](https://vercel.com/new).
2. Under **Storage**, connect a Postgres database such as Neon. This sets the database URLs.
3. Add `VAULT_PASSWORD` under **Settings > Environment Variables**, then deploy again.

Vercel then deploys every push to `main` by itself. To deploy from GitHub Actions instead, so that only commits that passed CI go live, turn off automatic deployments in Vercel's Git settings and add these to the GitHub environment `production` (**Settings > Environments**):

| Secret | Where to find it |
| --- | --- |
| `VERCEL_TOKEN` | Vercel account settings, **Tokens** |
| `VERCEL_ORG_ID` | `orgId` in `.vercel/project.json` after running `npx vercel link` |
| `VERCEL_PROJECT_ID` | `projectId` in the same file |

If any of them is missing, the Vercel job skips its steps and stays green.

### Pooled and direct database URLs

| Variable | Used for | Connection |
| --- | --- | --- |
| `DATABASE_URL` | The running app | Pooled, on serverless hosts |
| `DIRECT_URL` or `DATABASE_URL_UNPOOLED` | Migrations | Direct, not through a pooler |

Neon on Vercel sets `DATABASE_URL` and `DATABASE_URL_UNPOOLED` for you. With Supabase, use the transaction pooler for `DATABASE_URL` and the direct or session connection for `DIRECT_URL`. If the database has no pooler, `DATABASE_URL` alone is enough.

> **PunchlineVault has no user accounts.** Without `VAULT_PASSWORD`, anyone who knows the URL can read, edit and delete everything. With it, the browser asks for the password; any user name works.

## Keyboard shortcuts

| Keys | Action |
| --- | --- |
| `Cmd/Ctrl + K` | Search and commands |
| `N` | Add a joke, bit or special |
| `R` | Shuffle |
| `Space` | Reveal or hide the punchline in Shuffle, Practice and Rehearse |
| `←` `→` | Move through a rehearsal |
| `G` then `D` / `V` / `S` | Go to Dashboard / Vault / Setlists |
| `Cmd/Ctrl + S` | Save in the studio |
| `Cmd/Ctrl + Enter` | Save in the quick-add form |
| `Shift + D` | Switch light and dark |
| `?` | Show all shortcuts |

Shortcuts pause while you type in a field.

## Import format

Exports can be imported again without loss. A hand-made CSV needs only `format` and `setup`:

```csv
format,status,setup,punchline,laughScore,styles,tags
One-liner,Testing,"My plant died.","It left a note: ""water.""",7,"Dry, Dark","home, clean"
```

- Formats: `ONE_LINER`, `STANDUP_BIT`, `SATIRE_SKETCH`, `MEME_CAPTION`, `COMEDY_SPECIAL`. Labels such as `Stand-up bit` also work.
- Setlists are rows with `record` set to `collection`: `title` is the name, `notes` the description, `durationSec` the target, `itemIds` the running order.
- If any row is invalid, nothing is imported, and each problem is listed with its row, line and column.
- Records already in the vault are skipped unless you choose to overwrite them. An import never deletes items.
- Limits: 4 MB and 5,000 records per file.
- CSV cells that a spreadsheet would run as a formula are exported with a leading apostrophe, which import removes.

## Project structure

```
.github/workflows/    CI, deploy and Pages
examples/             Import files, valid and invalid
prisma/               Schema, migrations, seed script
scripts/              Production start and deploy checks
src/
  app/                Routes, API handlers, loading and error states
  components/         Feature components; ui/ holds the primitives
  demo/               Browser-storage version for GitHub Pages
  hooks/
  lib/                Domain logic, zod schemas, CSV/JSON code (no database access)
  server/             Prisma client, queries, server actions, import
  stores/             Zustand store for UI state
  proxy.ts            Optional password
tests/
  unit/               Vitest and Testing Library
  e2e/                Playwright, full app
  pages/              Playwright, static demo
Dockerfile, docker-entrypoint.sh, docker-compose.yml
docker-compose.dev.yml  Database only, for development
```

To change the schema, edit `prisma/schema.prisma` and run `npx prisma migrate dev --name my_change`.

## Good to know

- Search and filtering run in the browser over the whole vault. That is instant for a few thousand items, but not designed for much more.
- Stage time is estimated at 150 words a minute plus two seconds for each laugh. Set the seconds yourself in the studio to override it.

## Credits

Interaction ideas come from Linear and Notion. The architecture was informed by [next15-remix-jokes-rebuild](https://github.com/aurorascharff/next15-remix-jokes-rebuild), [memein-next](https://github.com/stdrouuu/memein-next) and [ComedyCountry](https://github.com/hondoentertainment/ComedyCountry); no code was copied from them.

Sample jokes credited to PunchlineVault were written for this project. Excerpts from Swift, Wilde and Bierce are in the public domain. Comedy specials are listed with our own short descriptions, and belong to their creators.

## License

[MIT](LICENSE)
