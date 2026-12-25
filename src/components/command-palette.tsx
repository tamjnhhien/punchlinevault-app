"use client";

import { Command } from "cmdk";
import {
  ChartColumn,
  Keyboard,
  Library,
  ListMusic,
  Moon,
  Plus,
  Search,
  Settings,
  Shuffle,
  SlidersHorizontal,
  Sun,
  SunMoon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useState, type ReactNode } from "react";
import { StatusIcon } from "@/components/status";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";
import { Skeleton } from "@/components/ui/skeleton";
import { useThemeSwitch } from "@/hooks/use-theme-switch";
import {
  FORMATS,
  FORMAT_LABEL,
  STATUSES,
  STATUS_LABEL,
  STYLES,
  itemName,
  normalize,
  searchText,
  type HumorItemDTO,
} from "@/lib/humor";
import { useUI } from "@/stores/ui";

const MAX_RESULTS = 12;

export function CommandPalette() {
  const open = useUI((s) => s.paletteOpen);
  const setOpen = useUI((s) => s.setPalette);
  // Kept between openings, so results appear at once while a fresh copy loads.
  const [items, setItems] = useState<HumorItemDTO[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    fetch("/api/items", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data: HumorItemDTO[]) => {
        setItems(data);
        setFailed(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent title="Search and commands" hideHeader className="h-[80dvh] md:h-auto">
        <Palette items={items} failed={failed} />
      </DialogContent>
    </Dialog>
  );
}

type Entry = { id: string; group: string; label: string; icon: ReactNode; hint?: string; run: () => void };

function Palette({ items, failed }: { items: HumorItemDTO[] | null; failed: boolean }) {
  const router = useRouter();
  const ui = useUI();
  const { change } = useThemeSwitch();
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);

  const index = useMemo(() => items?.map((item) => ({ item, text: searchText(item) })), [items]);
  const words = normalize(deferred).split(/\s+/).filter(Boolean);
  const results = words.length
    ? (index ?? []).filter(({ text }) => words.every((w) => text.includes(w))).slice(0, MAX_RESULTS)
    : [];

  const go = (path: string) => () => {
    ui.setPalette(false);
    ui.closeFocus();
    router.push(path);
  };
  const filter = (patch: Parameters<typeof ui.replaceFilters>[0]) => () => {
    ui.replaceFilters(patch);
    go("/vault")();
  };
  const theme = (name: string) => () => {
    ui.setPalette(false);
    change(name);
  };

  const entries: Entry[] = [
    { id: "new", group: "Actions", label: "Add a joke, bit or special", icon: <Plus />, hint: "N", run: () => ui.openQuickAdd() },
    { id: "shuffle", group: "Actions", label: "Shuffle a random laugh", icon: <Shuffle />, hint: "R", run: ui.openShuffle },
    { id: "dash", group: "Go to", label: "Dashboard", icon: <ChartColumn />, hint: "G D", run: go("/") },
    { id: "vault", group: "Go to", label: "Vault", icon: <Library />, hint: "G V", run: go("/vault") },
    { id: "sets", group: "Go to", label: "Setlists", icon: <ListMusic />, hint: "G S", run: go("/setlists") },
    { id: "settings", group: "Go to", label: "Settings, import and export", icon: <Settings />, run: go("/settings") },
    ...STATUSES.map((s) => ({ id: `s-${s}`, group: "Filter the vault", label: `Status: ${STATUS_LABEL[s]}`, icon: <StatusIcon status={s} />, run: filter({ status: s }) })),
    ...FORMATS.map((f) => ({ id: `f-${f}`, group: "Filter the vault", label: `Format: ${FORMAT_LABEL[f]}`, icon: <SlidersHorizontal />, run: filter({ format: f }) })),
    ...STYLES.map((s) => ({ id: `y-${s}`, group: "Filter the vault", label: `Style: ${s}`, icon: <SlidersHorizontal />, run: filter({ style: s }) })),
    { id: "t-light", group: "Theme", label: "Theme: Light", icon: <Sun />, run: theme("light") },
    { id: "t-dark", group: "Theme", label: "Theme: Dark", icon: <Moon />, run: theme("dark") },
    { id: "t-system", group: "Theme", label: "Theme: Match system", icon: <SunMoon />, run: theme("system") },
    {
      id: "keys",
      group: "Help",
      label: "Keyboard shortcuts",
      icon: <Keyboard />,
      hint: "?",
      run: () => {
        ui.setPalette(false);
        ui.setShortcuts(true);
      },
    },
  ];
  const visible = words.length
    ? entries.filter((e) => words.every((w) => normalize(`${e.group} ${e.label}`).includes(w)))
    : entries;
  const groups = [...new Set(visible.map((e) => e.group))];

  return (
    <Command shouldFilter={false} loop label="Search and commands" className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-3 border-b border-border px-4">
        <Search aria-hidden className="size-4 shrink-0 text-muted" />
        <Command.Input
          autoFocus
          value={query}
          onValueChange={setQuery}
          placeholder="Search jokes, authors, tags or commands"
          className="h-14 w-full bg-transparent text-base outline-none placeholder:text-muted"
        />
      </div>
      <Command.List className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2 md:max-h-96">
        {failed && words.length ? (
          <p role="alert" className="px-2.5 py-3 text-sm text-danger">
            {items
              ? "Showing the last loaded copy. The vault did not respond."
              : "The vault did not respond. Close this and open it again to retry."}
          </p>
        ) : null}
        {!items && !failed && words.length ? (
          <div role="status" aria-label="Loading your vault" className="space-y-2 p-2">
            <Skeleton className="h-8" />
            <Skeleton className="h-8 w-4/5" />
          </div>
        ) : null}

        {results.length ? (
          <Group heading="Vault">
            {results.map(({ item }) => (
              <Item key={item.id} value={item.id} onSelect={go(`/vault/${item.id}`)}>
                <StatusIcon status={item.status} />
                <span className="min-w-0 flex-1 truncate">{itemName(item, 120)}</span>
                <span className="hidden shrink-0 text-muted sm:inline">
                  {item.author || FORMAT_LABEL[item.format]}
                </span>
              </Item>
            ))}
          </Group>
        ) : null}

        {groups.map((group) => (
          <Group key={group} heading={group}>
            {visible
              .filter((e) => e.group === group)
              .map((e) => (
                <Item key={e.id} value={e.id} onSelect={e.run}>
                  <span className="text-muted [&_svg]:size-4">{e.icon}</span>
                  <span className="flex-1">{e.label}</span>
                  {e.hint ? (
                    <span className="hidden gap-1 md:flex">
                      {e.hint.split(" ").map((k) => (
                        <Kbd key={k}>{k}</Kbd>
                      ))}
                    </span>
                  ) : null}
                </Item>
              ))}
          </Group>
        ))}

        {query.trim() ? (
          <Group heading="Capture">
            <Item value="capture" onSelect={() => ui.openQuickAdd(query.trim())}>
              <Plus className="size-4 text-muted" />
              <span className="min-w-0 truncate">Add “{query.trim()}” as a new setup</span>
            </Item>
          </Group>
        ) : null}
      </Command.List>
    </Command>
  );
}

function Group({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <Command.Group
      heading={heading}
      className="mb-1 [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-muted"
    >
      {children}
    </Command.Group>
  );
}

function Item(props: { value: string; onSelect: () => void; children: ReactNode }) {
  return (
    <Command.Item
      {...props}
      className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-2.5 text-sm data-[selected=true]:bg-hover md:min-h-9"
    />
  );
}
