"use client";

import { FIELD_LABELS, type Format } from "@/lib/humor";
import { cn } from "@/lib/utils";

/**
 * A punchline hidden under a bar exactly as long as the line itself, so you can see how
 * much is coming without reading it. Revealing wipes the bar off in reading order.
 */
export function Punchline({
  text,
  format,
  revealed,
  onToggle,
  className,
}: {
  text: string;
  format: Format;
  revealed: boolean;
  onToggle: () => void;
  className?: string;
}) {
  const name = FIELD_LABELS[format].punchline.toLowerCase();
  if (!text) return <p className="text-sm text-muted">No {name} yet</p>;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={revealed}
      className={cn(
        "block min-h-11 w-full rounded-md py-1.5 text-left leading-[1.6] whitespace-pre-line",
        className,
      )}
    >
      <span className="sr-only">{revealed ? `Hide ${name}: ` : `Reveal ${name}`}</span>
      <span aria-hidden={!revealed} data-revealed={revealed} className="cover-line px-0.5">
        {text}
      </span>
    </button>
  );
}

export function Callbacks({ text }: { text: string }) {
  const lines = text.split("\n").filter((l) => l.trim());
  if (!lines.length) return null;
  return (
    <ul className="space-y-2 border-l-2 border-cover pl-4" aria-label="Tags and callbacks">
      {lines.map((line, i) => (
        <li key={i}>{line}</li>
      ))}
    </ul>
  );
}
