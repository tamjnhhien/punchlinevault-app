/** Shared domain vocabulary and pure helpers. Safe to import from client and server. */

export const FORMATS = [
  "ONE_LINER",
  "STANDUP_BIT",
  "SATIRE_SKETCH",
  "MEME_CAPTION",
  "COMEDY_SPECIAL",
] as const;
export type Format = (typeof FORMATS)[number];

export const FORMAT_LABEL: Record<Format, string> = {
  ONE_LINER: "One-liner",
  STANDUP_BIT: "Stand-up bit",
  SATIRE_SKETCH: "Satire / sketch",
  MEME_CAPTION: "Meme caption",
  COMEDY_SPECIAL: "Comedy special",
};

/** Field names change with the format: a special has a premise, a meme has an image. */
export const FIELD_LABELS: Record<
  Format,
  { setup: string; punchline: string; setupHint: string; punchlineHint: string }
> = {
  ONE_LINER: {
    setup: "Setup",
    punchline: "Punchline",
    setupHint: "My smart fridge sends me notifications now.",
    punchlineHint: "It says we need to talk.",
  },
  STANDUP_BIT: {
    setup: "Setup",
    punchline: "Punchline",
    setupHint: "What does the audience need to believe first?",
    punchlineHint: "The line that breaks it",
  },
  SATIRE_SKETCH: {
    setup: "Premise",
    punchline: "Turn",
    setupHint: "The straight-faced opening",
    punchlineHint: "Where it goes wrong",
  },
  MEME_CAPTION: {
    setup: "Image",
    punchline: "Caption",
    setupHint: "Describe the picture",
    punchlineHint: "The caption under it",
  },
  COMEDY_SPECIAL: {
    setup: "What it is",
    punchline: "Why it works",
    setupHint: "The special in a sentence",
    punchlineHint: "What to steal from its craft",
  },
};

export const STATUSES = ["IDEA", "TESTING", "STAGE_READY", "ARCHIVED"] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABEL: Record<Status, string> = {
  IDEA: "Idea",
  TESTING: "Testing",
  STAGE_READY: "Stage-ready",
  ARCHIVED: "Archived",
};

export const STYLES = [
  "Observational",
  "Dry",
  "Pun",
  "Satire",
  "Dark",
  "Tech",
] as const;
export type Style = (typeof STYLES)[number];

export type HumorItemDTO = {
  id: string;
  format: Format;
  status: Status;
  title: string;
  setup: string;
  punchline: string;
  callbacks: string;
  author: string;
  source: string;
  year: number | null;
  laughScore: number | null;
  laughs: number;
  durationSec: number | null;
  styles: Style[];
  tags: string[];
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export function splitList(value: string): string[] {
  const seen = new Set<string>();
  for (const part of value.split(",")) {
    const trimmed = part.trim().replace(/^#/, "");
    if (trimmed) seen.add(trimmed);
  }
  return [...seen];
}

export function itemName(item: Pick<HumorItemDTO, "title" | "setup">, max = 80) {
  const text = (item.title || item.setup).replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

const WORDS_PER_SECOND = 2.5; // A relaxed 150 words per minute.
const LAUGH_PAUSE_SEC = 2;

function countWords(text: string) {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

/** Spoken length plus a pause for the laugh after the punchline and each callback. */
export function estimateDuration(
  item: Pick<HumorItemDTO, "setup" | "punchline" | "callbacks">,
) {
  const callbackCount = item.callbacks.split("\n").filter((l) => l.trim()).length;
  const words =
    countWords(item.setup) + countWords(item.punchline) + countWords(item.callbacks);
  const pauses = (item.punchline.trim() ? 1 : 0) + callbackCount;
  return Math.max(1, Math.round(words / WORDS_PER_SECOND + pauses * LAUGH_PAUSE_SEC));
}

export function itemDuration(
  item: Pick<HumorItemDTO, "setup" | "punchline" | "callbacks" | "durationSec">,
) {
  return item.durationSec ?? estimateDuration(item);
}

export function formatDuration(totalSec: number) {
  if (totalSec < 60) return `${totalSec}s`;
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h) return m ? `${h}h ${m}m` : `${h}h`;
  return s ? `${m}m ${s}s` : `${m}m`;
}

/** Lowercase and strip accents, so "ca phe" finds "cà phê". */
export function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase();
}

export const SORTS = ["newest", "laughs", "score", "shortest"] as const;
export type Sort = (typeof SORTS)[number];
export const SORT_LABEL: Record<Sort, string> = {
  newest: "Newest",
  laughs: "Most laughs",
  score: "Highest score",
  shortest: "Shortest",
};

export type Filters = {
  query: string;
  status: Status | null;
  format: Format | null;
  style: Style | null;
};

export const NO_FILTERS: Filters = {
  query: "",
  status: null,
  format: null,
  style: null,
};

export function searchText(item: HumorItemDTO) {
  return normalize(
    [
      item.title,
      item.setup,
      item.punchline,
      item.callbacks,
      item.author,
      item.source,
      item.tags.join(" "),
      item.styles.join(" "),
      FORMAT_LABEL[item.format],
    ].join("\n"),
  );
}

export function matchesFilters(item: HumorItemDTO, f: Filters) {
  if (f.status && item.status !== f.status) return false;
  if (f.format && item.format !== f.format) return false;
  if (f.style && !item.styles.includes(f.style)) return false;
  const words = normalize(f.query).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const haystack = searchText(item);
  return words.every((w) => haystack.includes(w));
}

export function sortItems(items: HumorItemDTO[], sort: Sort) {
  const newest = (a: HumorItemDTO, b: HumorItemDTO) =>
    b.createdAt.localeCompare(a.createdAt);
  const by: Record<Sort, (a: HumorItemDTO, b: HumorItemDTO) => number> = {
    newest,
    laughs: (a, b) => b.laughs - a.laughs || newest(a, b),
    score: (a, b) => (b.laughScore ?? 0) - (a.laughScore ?? 0) || newest(a, b),
    shortest: (a, b) => itemDuration(a) - itemDuration(b) || newest(a, b),
  };
  return [...items].sort(by[sort]);
}
