"use client";

import { ChevronDown, Eye, EyeOff, Search, Shuffle, X } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { EmptyVault } from "@/components/empty-vault";
import { ItemRow } from "@/components/item-row";
import { EmptyState, PageHeader } from "@/components/page-header";
import { StatusIcon } from "@/components/status";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  FORMATS,
  FORMAT_LABEL,
  SORTS,
  SORT_LABEL,
  STATUSES,
  STATUS_LABEL,
  STYLES,
  matchesFilters,
  sortItems,
  type Format,
  type HumorItemDTO,
  type Sort,
  type Style,
} from "@/lib/humor";
import { cn, plural } from "@/lib/utils";
import { hasFilters, useUI } from "@/stores/ui";

const PAGE = 50;

export function VaultView({
  items,
  collections,
}: {
  items: HumorItemDTO[];
  collections: { id: string; name: string }[];
}) {
  const { filters, sort, setFilters, replaceFilters, setSort, openShuffle } = useUI();
  const [limit, setLimit] = useState(PAGE);
  const [revealAll, setRevealAll] = useState(false);
  const deferred = useDeferredValue(filters);

  const { shown, counts } = useMemo(() => {
    const beforeStatus = items.filter((i) => matchesFilters(i, { ...deferred, status: null }));
    return {
      shown: sortItems(
        deferred.status ? beforeStatus.filter((i) => i.status === deferred.status) : beforeStatus,
        sort,
      ),
      counts: Object.fromEntries([
        ["ALL", beforeStatus.length],
        ...STATUSES.map((s) => [s, beforeStatus.filter((i) => i.status === s).length]),
      ]) as Record<string, number>,
    };
  }, [items, deferred, sort]);

  if (!items.length) {
    return (
      <>
        <PageHeader title="Vault" />
        <EmptyVault />
      </>
    );
  }

  const filtered = hasFilters(filters);
  return (
    <>
      <PageHeader title="Vault">
        <Button aria-pressed={revealAll} onClick={() => setRevealAll(!revealAll)}>
          {revealAll ? <EyeOff /> : <Eye />}
          {revealAll ? "Cover all" : "Reveal all"}
        </Button>
        <Button onClick={openShuffle}>
          <Shuffle />
          Shuffle
        </Button>
      </PageHeader>

      <div
        role="group"
        aria-label="Status"
        className="-mx-4 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:px-0"
      >
        {([null, ...STATUSES] as const).map((s) => (
          <button
            key={s ?? "ALL"}
            type="button"
            aria-pressed={filters.status === s}
            onClick={() => setFilters({ status: s })}
            className={cn(
              "flex h-11 shrink-0 items-center gap-1.5 rounded-md px-3 text-sm md:h-8 md:px-2.5",
              filters.status === s ? "bg-hover font-medium" : "text-muted hover:bg-hover",
            )}
          >
            {s ? <StatusIcon status={s} /> : null}
            {s ? STATUS_LABEL[s] : "All"}
            <span className="text-muted tabular-nums">{counts[s ?? "ALL"]}</span>
          </button>
        ))}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2 border-b border-border pb-3">
        <div className="relative w-full md:w-64">
          <Search aria-hidden className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
          <Input
            type="search"
            aria-label="Search the vault"
            placeholder="Search"
            maxLength={200}
            value={filters.query}
            onChange={(e) => setFilters({ query: e.target.value })}
            className="pl-9"
          />
        </div>
        <FilterMenu
          label="Format"
          value={filters.format}
          options={FORMATS.map((f) => [f, FORMAT_LABEL[f]])}
          onChange={(v) => setFilters({ format: v as Format | null })}
        />
        <FilterMenu
          label="Style"
          value={filters.style}
          options={STYLES.map((s) => [s, s])}
          onChange={(v) => setFilters({ style: v as Style | null })}
        />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button aria-label={`Sort: ${SORT_LABEL[sort]}`}>
              {SORT_LABEL[sort]}
              <ChevronDown />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuRadioGroup value={sort} onValueChange={(v) => setSort(v as Sort)}>
              {SORTS.map((s) => (
                <DropdownMenuRadioItem key={s} value={s}>
                  {SORT_LABEL[s]}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        {filtered ? (
          <Button variant="ghost" onClick={() => replaceFilters({})}>
            <X />
            Clear
          </Button>
        ) : null}
      </div>

      <p role="status" className="sr-only">
        {plural(shown.length, "item")} shown
      </p>
      {shown.length ? (
        <>
          <ul className="divide-y divide-border">
            {shown.slice(0, limit).map((item) => (
              // Remounting on the global toggle resets rows that were flipped one by one.
              <ItemRow
                key={`${item.id}-${revealAll}`}
                item={item}
                collections={collections}
                defaultRevealed={revealAll}
              />
            ))}
          </ul>
          {shown.length > limit ? (
            <div className="mt-5 flex justify-center">
              <Button onClick={() => setLimit(limit + PAGE)}>
                Show more ({(shown.length - limit).toLocaleString("en")} left)
              </Button>
            </div>
          ) : null}
        </>
      ) : (
        <div className="mt-6">
          <EmptyState
            title="Nothing matches"
            text="No item fits every filter. Clear them, or try fewer words."
          >
            <Button variant="primary" onClick={() => replaceFilters({})}>
              Clear filters
            </Button>
          </EmptyState>
        </div>
      )}
    </>
  );
}

function FilterMenu({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string | null;
  options: (readonly [string, string])[];
  onChange: (value: string | null) => void;
}) {
  const current = options.find(([v]) => v === value)?.[1];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button aria-label={`${label}: ${current ?? "any"}`} className={cn(current && "border-primary")}>
          {current ?? label}
          <ChevronDown />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuRadioGroup value={value ?? ""} onValueChange={(v) => onChange(v || null)}>
          <DropdownMenuRadioItem value="">Any {label.toLowerCase()}</DropdownMenuRadioItem>
          {options.map(([v, text]) => (
            <DropdownMenuRadioItem key={v} value={v}>
              {text}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
