"use client";

import { FORMATS, FORMAT_LABEL, STYLES, type Format, type Style } from "@/lib/humor";
import { cn } from "@/lib/utils";

const chip =
  "h-11 shrink-0 rounded-full border px-3.5 text-sm whitespace-nowrap transition-colors md:h-8 md:px-3";
const on = "border-primary bg-primary text-primary-foreground";
const off = "border-border bg-raised hover:bg-hover";

export function FormatPicker({ value, onChange }: { value: Format; onChange: (f: Format) => void }) {
  return (
    <div role="group" aria-label="Format" className="flex flex-wrap gap-2 md:gap-1.5">
      {FORMATS.map((f) => (
        <button
          key={f}
          type="button"
          aria-pressed={f === value}
          onClick={() => onChange(f)}
          className={cn(chip, f === value ? on : off)}
        >
          {FORMAT_LABEL[f]}
        </button>
      ))}
    </div>
  );
}

export function StylePicker({
  value,
  onChange,
}: {
  value: Style[];
  onChange: (styles: Style[]) => void;
}) {
  return (
    <div role="group" aria-label="Styles" className="flex flex-wrap gap-2 md:gap-1.5">
      {STYLES.map((s) => {
        const selected = value.includes(s);
        return (
          <button
            key={s}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(selected ? value.filter((v) => v !== s) : [...value, s])}
            className={cn(chip, selected ? on : off)}
          >
            {s}
          </button>
        );
      })}
    </div>
  );
}
