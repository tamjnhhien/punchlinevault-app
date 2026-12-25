"use client";

import Link from "next/link";
import { FORMAT_LABEL, type Format, type Style } from "@/lib/humor";
import { useUI } from "@/stores/ui";

type Props =
  | { kind: "format"; data: { key: Format; count: number }[]; total: number }
  | { kind: "style"; data: { key: Style; count: number }[]; total: number };

/** One hue, because length alone carries the value. Each row opens the vault filtered to it. */
export function BreakdownBars({ kind, data, total }: Props) {
  const replaceFilters = useUI((s) => s.replaceFilters);
  const max = Math.max(1, ...data.map((d) => d.count));
  return (
    <ul>
      {data.map(({ key, count }) => {
        const label = kind === "format" ? FORMAT_LABEL[key as Format] : key;
        const share = total ? Math.round((count / total) * 100) : 0;
        return (
          <li key={key}>
            <Link
              href="/vault"
              onClick={() => replaceFilters({ [kind]: key })}
              title={`${label}: ${count} of ${total} items (${share}%)`}
              className="-mx-2 grid min-h-11 grid-cols-[7.5rem_1fr_2rem] items-center gap-3 rounded-md px-2 text-sm hover:bg-hover md:min-h-9"
            >
              <span className="truncate">{label}</span>
              <span aria-hidden className="h-2.5">
                {count ? (
                  <span
                    className="block h-full rounded-r bg-chart"
                    style={{ width: `${(count / max) * 100}%` }}
                  />
                ) : null}
              </span>
              <span className="text-right tabular-nums">{count}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
