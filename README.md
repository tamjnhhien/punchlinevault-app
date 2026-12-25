# PunchlineVault

A place to write jokes, rehearse them, and put them in running order. Punchlines stay covered until you flip them, so you can test the timing as well as the words.

Built with Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui-style Radix components, Prisma, and PostgreSQL or SQLite.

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

## Run it locally

Needs Node.js 20.19 or newer. No Docker, no database server.

```bash
git clone https://github.com/tamjnhhien/punchlinevault-app.git
cd punchlinevault-app
npm install
npm run setup   # creates prisma/dev.db (SQLite) and adds sample content
npm run dev     # http://localhost:3000
```

### Use PostgreSQL instead

The database is chosen by `DATABASE_URL`. Nothing in the code changes.

```bash
cp .env.example .env   # set DATABASE_URL to a postgresql:// URL
npm run setup          # regenerates the client, migrates, seeds
npm run dev
```

To go back to SQLite, remove `DATABASE_URL` (or set it to `file:./prisma/dev.db`) and run `npm run setup` again. The Prisma client is generated for one database at a time, so always run `setup` after switching.

## Deploy to Vercel

1. Import the repository at [vercel.com/new](https://vercel.com/new). The settings are detected automatically.
2. Under **Storage**, connect a Postgres database such as Neon. This sets `DATABASE_URL`.
3. Add `VAULT_PASSWORD` under **Settings > Environment Variables**, then deploy again.

The build runs `vercel-build`: it applies migrations, adds the sample content to a brand-new database, and builds the app. The first build fails with a clear message if there is no `DATABASE_URL` yet.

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
prisma/
  schema.prisma       Canonical schema (PostgreSQL)
  migrations/         PostgreSQL migrations
  sqlite/             Generated SQLite schema and its migrations
  seed.ts
src/
  app/                Routes, API handlers, loading and error states
  components/         Feature components; ui/ holds the primitives
  lib/                Domain vocabulary, zod schemas, CSV/JSON code (no database access)
  server/             Prisma client, queries, server actions, import
  stores/             Zustand store for UI state
  proxy.ts            Optional password
tests/
```

### Changing the schema

```bash
# 1. Edit prisma/schema.prisma, then derive the SQLite one
npm run db:schema:sync
# 2. Create a migration for each database
DATABASE_URL="file:./prisma/dev.db" npx prisma migrate dev --name my_change
DATABASE_URL="postgresql://..." npx prisma migrate dev --name my_change
```

## Checks

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Good to know

- Search and filtering run in the browser over the whole vault. That is instant for a few thousand items, but not designed for much more.
- Stage time is estimated at 150 words a minute plus two seconds for each laugh. Set the seconds yourself in the studio to override it.

## Credits

Interaction ideas come from Linear and Notion. The architecture was informed by [next15-remix-jokes-rebuild](https://github.com/aurorascharff/next15-remix-jokes-rebuild), [memein-next](https://github.com/stdrouuu/memein-next) and [ComedyCountry](https://github.com/hondoentertainment/ComedyCountry); no code was copied from them.

Sample jokes credited to PunchlineVault were written for this project. Excerpts from Swift, Wilde and Bierce are in the public domain. Comedy specials are listed with our own short descriptions, and belong to their creators.

## License

[MIT](LICENSE)
