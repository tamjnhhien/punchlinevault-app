/** Reading and writing the JSON and CSV backup formats. Pure: no database access. */
import Papa from "papaparse";
import type { z } from "zod";
import { FORMATS, STATUSES, STYLES, splitList, type HumorItemDTO } from "./humor";
import {
  importCollectionSchema,
  importItemSchema,
  type ImportCollection,
  type ImportItem,
} from "./schemas";

export const MAX_IMPORT_BYTES = 4_000_000; // Vercel rejects bodies above 4.5 MB.
export const MAX_IMPORT_RECORDS = 5000;
const MAX_ERRORS = 100;

export type ExportCollection = {
  id: string;
  name: string;
  description: string;
  targetSec: number | null;
  createdAt: string;
  itemIds: string[];
};
export type VaultExport = { items: HumorItemDTO[]; collections: ExportCollection[] };

export type ImportError = {
  /** "Row 4 (line 7)" for CSV, "items[3]" for JSON. */
  where: string;
  field: string;
  message: string;
};
export type ParsedImport = {
  items: ImportItem[];
  collections: ImportCollection[];
  errors: ImportError[];
};

const COLUMNS = [
  "record",
  "id",
  "format",
  "status",
  "title",
  "setup",
  "punchline",
  "callbacks",
  "author",
  "source",
  "year",
  "laughScore",
  "laughs",
  "durationSec",
  "styles",
  "tags",
  "notes",
  "itemIds",
  "createdAt",
  "updatedAt",
] as const;
type Column = (typeof COLUMNS)[number];

/* Spreadsheets run cells that start with these characters as formulas. A leading
   apostrophe disarms them, and is removed again on import. */
const RISKY = /^['=+\-@\t\r]/;
const guard = (cell: string) => (RISKY.test(cell) ? `'${cell}` : cell);
const unguard = (cell: string) =>
  cell.startsWith("'") && RISKY.test(cell.slice(1)) ? cell.slice(1) : cell;

export function toJson(data: VaultExport) {
  return JSON.stringify(
    { app: "PunchlineVault", version: 1, exportedAt: new Date().toISOString(), ...data },
    null,
    2,
  );
}

export function toCsv(data: VaultExport) {
  const rows: Partial<Record<Column, string | number | null>>[] = [
    ...data.items.map((item) => ({
      ...item,
      record: "item",
      styles: item.styles.join(", "),
      tags: item.tags.join(", "),
    })),
    ...data.collections.map((c) => ({
      record: "collection",
      id: c.id,
      title: c.name,
      notes: c.description,
      durationSec: c.targetSec,
      itemIds: c.itemIds.join(", "),
      createdAt: c.createdAt,
    })),
  ];
  const csv = Papa.unparse(
    {
      fields: [...COLUMNS],
      data: rows.map((row) => COLUMNS.map((col) => guard(String(row[col] ?? "")))),
    },
    { newline: "\r\n" },
  );
  return `\uFEFF${csv}\r\n`; // The BOM makes Excel read UTF-8.
}

class Collector {
  errors: ImportError[] = [];
  add(where: string, field: string, message: string) {
    if (this.errors.length < MAX_ERRORS) this.errors.push({ where, field, message });
  }
  addIssues(where: string, error: z.ZodError, rename: (field: string) => string = (f) => f) {
    for (const issue of error.issues) {
      this.add(where, rename(issue.path.map(String).join(".")) || "(whole record)", issue.message);
    }
  }
}

function checkDuplicates(
  records: { id?: string }[],
  places: string[],
  field: string,
  out: Collector,
) {
  const seen = new Map<string, string>();
  records.forEach(({ id }, i) => {
    if (!id) return;
    const first = seen.get(id);
    if (first) out.add(places[i], field, `Same id as ${first}`);
    else seen.set(id, places[i]);
  });
}

export function parseJson(text: string): ParsedImport {
  const out = new Collector();
  const items: ImportItem[] = [];
  const collections: ImportCollection[] = [];
  const done = () => ({ items, collections, errors: out.errors });

  let raw: unknown;
  try {
    raw = JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch (error) {
    out.add("File", "(whole file)", `Not valid JSON: ${(error as Error).message}`);
    return done();
  }
  // A bare array of items is accepted as well as a full backup.
  const root = (Array.isArray(raw) ? { items: raw } : raw) as Record<string, unknown> | null;
  if (!root || typeof root !== "object" || (!("items" in root) && !("collections" in root))) {
    out.add("File", "items", "Expected an object with an “items” or “collections” list");
    return done();
  }
  const list = (key: "items" | "collections") => {
    const value = root[key] ?? [];
    if (Array.isArray(value)) return value as unknown[];
    out.add("File", key, "Must be a list");
    return [];
  };
  const rawItems = list("items");
  const rawCollections = list("collections");
  if (rawItems.length + rawCollections.length > MAX_IMPORT_RECORDS) {
    out.add("File", "(whole file)", `More than ${MAX_IMPORT_RECORDS} records. Split the file.`);
    return done();
  }

  const itemPlaces: string[] = [];
  rawItems.forEach((value, i) => {
    const parsed = importItemSchema.safeParse(value);
    if (parsed.success) {
      items.push(parsed.data);
      itemPlaces.push(`items[${i}]`);
    } else out.addIssues(`items[${i}]`, parsed.error);
  });
  const collectionPlaces: string[] = [];
  rawCollections.forEach((value, i) => {
    const parsed = importCollectionSchema.safeParse(value);
    if (parsed.success) {
      collections.push(parsed.data);
      collectionPlaces.push(`collections[${i}]`);
    } else out.addIssues(`collections[${i}]`, parsed.error);
  });
  checkDuplicates(items, itemPlaces, "id", out);
  checkDuplicates(collections, collectionPlaces, "id", out);
  return done();
}

/** Accepts "Stand-up bit", "standup_bit" or "STANDUP_BIT". Unknown values reach zod as typed. */
function looseEnum<T extends string>(value: string, options: readonly T[]): string {
  const key = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
  return options.find((o) => key(o) === key(value)) ?? value;
}

export function parseCsv(text: string): ParsedImport {
  const out = new Collector();
  const items: ImportItem[] = [];
  const collections: ImportCollection[] = [];
  const source = text.replace(/^\uFEFF/, "");

  // Collect rows with the line each one starts on; quoted cells can span lines.
  const rows: { cells: string[]; line: number }[] = [];
  let offset = 0;
  let line = 1;
  let tooMany = false;
  Papa.parse<string[]>(source, {
    step(result, parser) {
      const cells = result.data;
      const at = `Line ${line}`;
      for (const e of result.errors) {
        if (e.type === "Quotes") out.add(at, "(whole row)", e.message);
      }
      if (cells.some((c) => c.trim())) rows.push({ cells, line });
      line += source.slice(offset, result.meta.cursor).split(/\r\n|\r|\n/).length - 1;
      offset = result.meta.cursor;
      if (rows.length > MAX_IMPORT_RECORDS + 1) {
        tooMany = true;
        parser.abort();
      }
    },
  });

  const done = () => ({ items, collections, errors: out.errors });
  if (tooMany) {
    out.add("File", "(whole file)", `More than ${MAX_IMPORT_RECORDS} rows. Split the file.`);
    return done();
  }
  if (!rows.length) {
    out.add("File", "(whole file)", "The file is empty");
    return done();
  }

  const header = rows[0].cells.map((h) => h.trim());
  const known = new Map(COLUMNS.map((c) => [c.toLowerCase(), c]));
  const columns = header.map((h) => known.get(h.toLowerCase()));
  header.forEach((h, i) => {
    if (!h && !rows.some((r) => r.cells[i]?.trim())) return; // Trailing empty column.
    if (!columns[i]) out.add("Header", h || `column ${i + 1}`, "Unknown column");
    else if (columns.indexOf(columns[i]) !== i) out.add("Header", h, "This column appears twice");
  });
  for (const required of ["format", "setup"] as const) {
    if (!columns.includes(required)) out.add("Header", required, "Required column is missing");
  }
  if (out.errors.length) return done();

  const itemPlaces: string[] = [];
  const collectionPlaces: string[] = [];
  rows.slice(1).forEach(({ cells, line }, i) => {
    const where = `Row ${i + 2} (line ${line})`;
    if (cells.length > header.length) {
      out.add(where, "(whole row)", `${cells.length} cells, but the header has ${header.length}`);
      return;
    }
    const row = {} as Record<Column, string>;
    for (const col of COLUMNS) row[col] = "";
    columns.forEach((col, c) => {
      if (col) row[col] = unguard(cells[c] ?? "").replace(/\r\n?/g, "\n");
    });

    let numbersOk = true;
    const number = (col: Column) => {
      const value = row[col].trim();
      if (!value) return undefined;
      if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value);
      out.add(where, col, `“${value.slice(0, 40)}” is not a number`);
      numbersOk = false;
      return undefined;
    };
    const optional = (col: Column) => row[col].trim() || undefined;

    const kind = row.record.trim().toLowerCase() || "item";
    if (kind === "item") {
      const parsed = importItemSchema.safeParse({
        id: optional("id"),
        format: looseEnum(row.format, FORMATS),
        status: row.status.trim() ? looseEnum(row.status, STATUSES) : undefined,
        title: row.title,
        setup: row.setup,
        punchline: row.punchline,
        callbacks: row.callbacks,
        author: row.author,
        source: row.source,
        year: number("year"),
        laughScore: number("laughScore"),
        laughs: number("laughs"),
        durationSec: number("durationSec"),
        styles: splitList(row.styles).map((s) => looseEnum(s, STYLES)),
        tags: splitList(row.tags),
        notes: row.notes,
        createdAt: optional("createdAt"),
        updatedAt: optional("updatedAt"),
      });
      if (!parsed.success) out.addIssues(where, parsed.error);
      else if (numbersOk) {
        items.push(parsed.data);
        itemPlaces.push(where);
      }
    } else if (kind === "collection") {
      const parsed = importCollectionSchema.safeParse({
        id: optional("id"),
        name: row.title,
        description: row.notes,
        targetSec: number("durationSec"),
        itemIds: splitList(row.itemIds),
        createdAt: optional("createdAt"),
      });
      const columnFor: Record<string, string> = {
        name: "title",
        description: "notes",
        targetSec: "durationSec",
      };
      if (!parsed.success) out.addIssues(where, parsed.error, (f) => columnFor[f] ?? f);
      else if (numbersOk) {
        collections.push(parsed.data);
        collectionPlaces.push(where);
      }
    } else {
      out.add(where, "record", `“${kind.slice(0, 40)}” must be “item” or “collection”`);
    }
  });
  checkDuplicates(items, itemPlaces, "id", out);
  checkDuplicates(collections, collectionPlaces, "id", out);
  return done();
}
