"use client";

import { ArrowLeft, ArrowRight, Shuffle, X } from "lucide-react";
import Link from "next/link";
import { Dialog as Primitive } from "radix-ui";
import { useCallback, useEffect, useRef, useState } from "react";
import { LaughButton } from "@/components/laugh-button";
import { Callbacks, Punchline } from "@/components/punchline";
import { StatusIcon } from "@/components/status";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Skeleton } from "@/components/ui/skeleton";
import {
  FIELD_LABELS,
  FORMAT_LABEL,
  STATUS_LABEL,
  formatDuration,
  itemDuration,
  type HumorItemDTO,
} from "@/lib/humor";
import { plural } from "@/lib/utils";
import { hasFilters, useUI } from "@/stores/ui";

/** True while the palette or another dialog sits on top and owns the keyboard. */
function isCovered() {
  const { paletteOpen, quickAdd, shortcutsOpen } = useUI.getState();
  return paletteOpen || Boolean(quickAdd) || shortcutsOpen;
}

export function FocusOverlay() {
  const focus = useUI((s) => s.focus);
  const close = useUI((s) => s.closeFocus);
  return (
    <Primitive.Root open={Boolean(focus)} onOpenChange={(open) => !open && close()}>
      <Primitive.Portal>
        <Primitive.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            // Focus the panel itself, so Space is free to reveal the punchline.
            e.preventDefault();
            (e.currentTarget as HTMLElement).focus();
          }}
          className="fixed inset-0 z-40 flex flex-col bg-background pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] outline-none animate-fade"
        >
          {focus?.mode === "queue" ? <Rehearsal {...focus} /> : focus ? <ShuffleDraw /> : null}
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}

function ShuffleDraw() {
  const filters = useUI((s) => s.filters);
  const replaceFilters = useUI((s) => s.replaceFilters);
  const [item, setItem] = useState<HumorItemDTO | null>(null);
  const [pool, setPool] = useState(0);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const seen = useRef<string[]>([]);
  const request = useRef<AbortController | null>(null);

  const draw = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const params = new URLSearchParams({ query: filters.query, seen: seen.current.join(",") });
    if (filters.status) params.set("status", filters.status);
    if (filters.format) params.set("format", filters.format);
    if (filters.style) params.set("style", filters.style);
    try {
      const response = await fetch(`/api/shuffle?${params}`, { signal: controller.signal });
      if (!response.ok) throw new Error(String(response.status));
      const data = (await response.json()) as { item: HumorItemDTO | null; poolSize: number };
      if (data.item) seen.current = [...seen.current, data.item.id].slice(-50);
      setItem(data.item);
      setPool(data.poolSize);
      setState("ready");
    } catch {
      if (!controller.signal.aborted) setState("error");
    }
  }, [filters]);

  useEffect(() => {
    // Deferred so that the first draw happens after paint, not during the effect.
    const timer = setTimeout(draw);
    return () => {
      clearTimeout(timer);
      request.current?.abort();
    };
  }, [draw]);

  const filtered = hasFilters(filters);
  return (
    <FocusCard
      heading="Shuffle"
      progress={
        state === "ready"
          ? `Drawing from ${plural(pool, "item")}${filtered ? " that match your filters" : ""}`
          : ""
      }
      item={state === "ready" ? item : null}
      onLaughs={(id, laughs) =>
        setItem((current) => (current?.id === id ? { ...current, laughs } : current))
      }
      next={{ label: "Shuffle", hint: "R", keys: ["r", "ArrowRight"], run: draw }}
      placeholder={
        state === "loading" ? (
          <div role="status" aria-label="Drawing an item" className="space-y-4">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-3/4" />
            <Skeleton className="mt-8 h-9 w-5/6" />
          </div>
        ) : state === "error" ? (
          <Message
            title="Could not draw an item"
            text="The vault did not respond. Check your connection, then try again."
            action="Try again"
            onAction={() => {
              setState("loading");
              void draw();
            }}
          />
        ) : (
          <Message
            title={filtered ? "Nothing matches your filters" : "Your vault is empty"}
            text={
              filtered
                ? "Shuffle uses the filters set in the Vault."
                : "Add a joke first, then shuffle it."
            }
            action={filtered ? "Clear filters" : undefined}
            onAction={() => replaceFilters({})}
          />
        )
      }
    />
  );
}

function Rehearsal({
  title,
  items: initial,
  start,
}: {
  title: string;
  items: HumorItemDTO[];
  start: number;
}) {
  const [items, setItems] = useState(initial);
  const [index, setIndex] = useState(start);
  const single = items.length === 1;
  const last = index >= items.length - 1;
  return (
    <FocusCard
      heading={title}
      progress={single ? "" : `${index + 1} of ${items.length}`}
      item={items[index] ?? null}
      onLaughs={(id, laughs) =>
        setItems((list) => list.map((i) => (i.id === id ? { ...i, laughs } : i)))
      }
      previous={single ? undefined : { disabled: index === 0, run: () => setIndex((i) => Math.max(0, i - 1)) }}
      next={
        single
          ? undefined
          : {
              label: "Next",
              hint: "→",
              keys: ["ArrowRight"],
              disabled: last,
              run: () => setIndex((i) => Math.min(items.length - 1, i + 1)),
            }
      }
      placeholder={<Message title="Nothing to rehearse" text="Add items to this setlist first." />}
    />
  );
}

function Message({
  title,
  text,
  action,
  onAction,
}: {
  title: string;
  text: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div role="status">
      <p className="font-voice text-2xl font-semibold">{title}</p>
      <p className="mt-2 text-muted">{text}</p>
      {action ? (
        <Button className="mt-5" onClick={onAction}>
          {action}
        </Button>
      ) : null}
    </div>
  );
}

function FocusCard({
  heading,
  progress,
  item,
  onLaughs,
  previous,
  next,
  placeholder,
}: {
  heading: string;
  progress: string;
  item: HumorItemDTO | null;
  onLaughs: (id: string, laughs: number) => void;
  previous?: { disabled: boolean; run: () => void };
  next?: { label: string; hint: string; keys: string[]; disabled?: boolean; run: () => void };
  placeholder: React.ReactNode;
}) {
  const close = useUI((s) => s.closeFocus);
  const [revealedId, setRevealedId] = useState<string | null>(null);
  const revealed = Boolean(item && revealedId === item.id);
  const toggle = () => setRevealedId(revealed || !item ? null : item.id);

  const handlers = useRef({ toggle, previous, next });
  useEffect(() => {
    handlers.current = { toggle, previous, next };
  });

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isCovered()) return;
      const { toggle, previous, next } = handlers.current;
      if (event.key === " ") {
        // Always reveal, even when a button such as Next still has focus.
        event.preventDefault();
        if (!event.repeat) toggle();
      } else if (next && !next.disabled && next.keys.includes(event.key.length === 1 ? event.key.toLowerCase() : event.key)) {
        event.preventDefault();
        if (!event.repeat) {
          setRevealedId(null);
          next.run();
        }
      } else if (event.key === "ArrowLeft" && previous && !previous.disabled) {
        event.preventDefault();
        setRevealedId(null);
        previous.run();
      }
    }
    // Buttons fire on Space key-up, so that has to be swallowed as well.
    function onKeyUp(event: KeyboardEvent) {
      if (event.key === " " && !isCovered()) event.preventDefault();
    }
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
    };
  }, []);

  const labels = item ? FIELD_LABELS[item.format] : null;
  return (
    <>
      <header className="flex items-center justify-between gap-3 py-2 pr-2 pl-5 md:pr-4 md:pl-8">
        <div className="min-w-0">
          <Primitive.Title className="truncate font-semibold">{heading}</Primitive.Title>
          <p className="text-sm text-muted tabular-nums">{progress || "\u00a0"}</p>
        </div>
        <Primitive.Close asChild>
          <Button variant="ghost" size="icon" aria-label="Close">
            <X />
          </Button>
        </Primitive.Close>
      </header>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 md:px-8">
        <div className="mx-auto my-auto w-full max-w-2xl py-6">
          {item && labels ? (
            <article key={item.id}>
              {item.title ? <h2 className="mb-3 text-muted">{item.title}</h2> : null}
              <p className="font-voice text-2xl leading-snug font-medium text-pretty whitespace-pre-line md:text-[2rem]">
                {item.setup}
              </p>
              <Punchline
                text={item.punchline}
                format={item.format}
                revealed={revealed}
                onToggle={toggle}
                className="mt-5 font-voice text-2xl font-semibold md:text-[2rem]"
              />
              {revealed ? (
                <div className="mt-5 text-lg animate-fade">
                  <Callbacks text={item.callbacks} />
                </div>
              ) : null}
              <p className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <StatusIcon status={item.status} />
                  {STATUS_LABEL[item.status]}
                </span>
                <span>{FORMAT_LABEL[item.format]}</span>
                <span>{formatDuration(itemDuration(item))}</span>
                {item.author ? <span>{item.author}</span> : null}
                <Link
                  href={`/vault/${item.id}`}
                  onClick={close}
                  className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-foreground md:min-h-0"
                >
                  Open in studio
                </Link>
              </p>
            </article>
          ) : (
            placeholder
          )}
        </div>
      </div>

      {item ? (
        <footer className="border-t border-border px-5 py-3 md:px-8">
          <div className="mx-auto flex max-w-2xl items-center gap-2">
            <LaughButton
              key={item.id}
              id={item.id}
              laughs={item.laughs}
              onCounted={(n) => onLaughs(item.id, n)}
              className="h-12 px-4 md:h-11"
            />
            <div className="ml-auto flex gap-2">
              {previous ? (
                <Button
                  size="icon"
                  className="size-12 md:size-11"
                  aria-label="Previous"
                  disabled={previous.disabled}
                  onClick={() => {
                    setRevealedId(null);
                    previous.run();
                  }}
                >
                  <ArrowLeft />
                </Button>
              ) : null}
              {next ? (
                <Button
                  variant="primary"
                  className="h-12 px-5 md:h-11 md:px-4"
                  disabled={next.disabled}
                  onClick={() => {
                    setRevealedId(null);
                    next.run();
                  }}
                >
                  {next.label === "Shuffle" ? <Shuffle /> : <ArrowRight />}
                  {next.label}
                </Button>
              ) : null}
            </div>
          </div>
          <p className="mx-auto mt-3 hidden max-w-2xl items-center gap-2 text-sm text-muted md:flex">
            <Kbd>Space</Kbd> {revealed ? "Hide" : "Reveal"}
            {next ? (
              <>
                <Kbd className="ml-3">{next.hint}</Kbd> {next.label}
              </>
            ) : null}
            <Kbd className="ml-3">Esc</Kbd> Close
          </p>
        </footer>
      ) : null}
    </>
  );
}
