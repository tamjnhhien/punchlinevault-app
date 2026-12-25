import { z } from "zod";
import { FORMATS, STATUSES, STYLES } from "./humor";

const oneOf = <const T extends readonly [string, ...string[]]>(values: T) =>
  z.enum(values, { error: `Use one of: ${values.join(", ")}` });
const text = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters`);
const id = z
  .string()
  .regex(/^[A-Za-z0-9_-]{1,64}$/, "Use letters, digits, - or _ (up to 64 characters)");

// The comma is the separator used in storage, so a single tag cannot contain one.
const tag = z.string().trim().min(1).max(40).regex(/^[^,]*$/, "A tag cannot contain a comma");

export const itemInputSchema = z.object({
  format: oneOf(FORMATS),
  status: oneOf(STATUSES).default("IDEA"),
  title: text(200).default(""),
  setup: text(5000).min(1, "Write a setup first"),
  punchline: text(5000).default(""),
  callbacks: text(5000).default(""),
  author: text(200).default(""),
  source: text(500).default(""),
  year: z.number().int().min(1, "Use a year from 1 to 2200").max(2200, "Use a year from 1 to 2200").nullable().default(null),
  laughScore: z
    .number()
    .int("Use a whole number from 1 to 10")
    .min(1, "Use a whole number from 1 to 10")
    .max(10, "Use a whole number from 1 to 10")
    .nullable()
    .default(null),
  durationSec: z.number().int().min(1).max(86_400).nullable().default(null),
  styles: z.array(oneOf(STYLES)).max(STYLES.length).default([]),
  tags: z.array(tag).max(20, "Use at most 20 tags").default([]),
  notes: text(10_000).default(""),
});
export type ItemInput = z.input<typeof itemInputSchema>;

export const collectionInputSchema = z.object({
  name: text(120).min(1, "Give the setlist a name"),
  description: text(1000).default(""),
  targetSec: z.number().int().min(1).max(86_400).nullable().default(null),
});
export type CollectionInput = z.input<typeof collectionInputSchema>;

export const filtersSchema = z.object({
  query: z.string().max(200).default(""),
  status: z.enum(STATUSES).nullable().default(null),
  format: z.enum(FORMATS).nullable().default(null),
  style: z.enum(STYLES).nullable().default(null),
});

const timestamp = z.iso.datetime({ offset: true, error: "Use an ISO date such as 2026-01-31T20:00:00Z" });

export const importItemSchema = itemInputSchema.extend({
  id: id.optional(),
  laughs: z.number().int().min(0).max(1_000_000_000).default(0),
  createdAt: timestamp.optional(),
  updatedAt: timestamp.optional(),
});
export type ImportItem = z.output<typeof importItemSchema>;

export const importCollectionSchema = collectionInputSchema.extend({
  id: id.optional(),
  itemIds: z.array(id).max(5000).default([]),
  createdAt: timestamp.optional(),
});
export type ImportCollection = z.output<typeof importCollectionSchema>;

export const idSchema = id;
