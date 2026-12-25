"use client";

import { ArrowLeft, Maximize2, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import { FormatPicker, StylePicker } from "@/components/item-fields";
import { LaughButton } from "@/components/laugh-button";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm";
import { FieldError, Input, Label, NativeSelect, Textarea } from "@/components/ui/input";
import {
  FIELD_LABELS,
  STATUSES,
  STATUS_LABEL,
  estimateDuration,
  formatDuration,
  itemName,
  splitList,
  type HumorItemDTO,
  type Status,
} from "@/lib/humor";
import { cn } from "@/lib/utils";
import {
  addToCollection,
  deleteItem,
  removeFromCollection,
  updateItem,
} from "@/server/actions";
import { useUI } from "@/stores/ui";

function toDraft(item: HumorItemDTO) {
  return {
    format: item.format,
    status: item.status,
    title: item.title,
    setup: item.setup,
    punchline: item.punchline,
    callbacks: item.callbacks,
    author: item.author,
    source: item.source,
    year: item.year?.toString() ?? "",
    laughScore: item.laughScore,
    durationSec: item.durationSec?.toString() ?? "",
    styles: item.styles,
    tags: item.tags.join(", "),
    notes: item.notes,
  };
}
type Draft = ReturnType<typeof toDraft>;

const toNumber = (value: string) => (value.trim() ? Number(value) : null);

export function Studio({
  item,
  collections,
  memberOf,
}: {
  item: HumorItemDTO;
  collections: { id: string; name: string }[];
  memberOf: string[];
}) {
  const router = useRouter();
  const openQueue = useUI((s) => s.openQueue);
  const [saved, setSaved] = useState<Draft>(() => toDraft(item));
  const [draft, setDraft] = useState<Draft>(saved);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const uid = useId();

  const dirty = JSON.stringify(saved) !== JSON.stringify(draft);
  const labels = FIELD_LABELS[draft.format];
  const estimate = estimateDuration(draft);
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setErrors(({ [key]: _cleared, ...rest }) => rest);
  };

  function save() {
    if (pending || !dirty) return;
    startTransition(async () => {
      const result = await updateItem(item.id, {
        ...draft,
        year: toNumber(draft.year),
        durationSec: toNumber(draft.durationSec),
        tags: splitList(draft.tags),
      });
      if (!result.ok) {
        setErrors(result.fields ?? {});
        toast.error(result.error);
        return;
      }
      const next = toDraft(result.data);
      setSaved(next);
      // Keep anything typed while the save was in flight.
      setDraft((current) => (current === draft ? next : current));
      setErrors({});
      toast.success("Saved");
    });
  }

  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveRef.current();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function leave(event: React.MouseEvent) {
    if (dirty && !window.confirm("Leave without saving your changes?")) event.preventDefault();
  }

  const invalid = (key: string) => ({
    id: `${uid}-${key}`,
    "aria-invalid": Boolean(errors[key]),
    "aria-describedby": errors[key] ? `${uid}-${key}-error` : undefined,
  });
  const field = (key: string, label: string, control: ReactNode) => (
    <div>
      <Label htmlFor={`${uid}-${key}`}>{label}</Label>
      {control}
      <FieldError id={`${uid}-${key}-error`}>{errors[key]}</FieldError>
    </div>
  );

  return (
    <>
      <div className="sticky top-[calc(3.25rem+env(safe-area-inset-top))] z-20 -mx-4 mb-4 flex items-center gap-2 border-b border-border bg-background px-2 py-1.5 md:static md:mx-0 md:border-0 md:px-0">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/vault" aria-label="Back to the vault" onClick={leave}>
            <ArrowLeft />
          </Link>
        </Button>
        <p role="status" className="text-sm text-muted">
          {dirty ? "Unsaved changes" : "Saved"}
        </p>
        <div className="ml-auto flex items-center gap-2">
          <Button
            size="icon"
            aria-label="Practice"
            title="Practice"
            onClick={() =>
              openQueue("Practice", [
                {
                  ...item,
                  ...draft,
                  year: toNumber(draft.year),
                  durationSec: toNumber(draft.durationSec),
                  tags: splitList(draft.tags),
                },
              ])
            }
          >
            <Maximize2 />
          </Button>
          <Button variant="primary" disabled={!dirty || pending} onClick={save}>
            {pending ? "Saving…" : "Save"}
          </Button>
        </div>
      </div>

      <h1 className="sr-only">Edit {itemName(item, 60)}</h1>
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="min-w-0 space-y-6">
          <input
            {...invalid("title")}
            aria-label="Title"
            value={draft.title}
            maxLength={200}
            onChange={(e) => set("title", e.target.value)}
            placeholder="Untitled"
            className="h-12 w-full rounded-sm bg-transparent font-voice text-3xl font-semibold tracking-tight placeholder:text-muted"
          />
          <FormatPicker value={draft.format} onChange={(f) => set("format", f)} />
          {field(
            "setup",
            labels.setup,
            <Textarea
              {...invalid("setup")}
              value={draft.setup}
              maxLength={5000}
              onChange={(e) => set("setup", e.target.value)}
              placeholder={labels.setupHint}
              className="min-h-28 font-voice text-lg md:text-lg"
            />,
          )}
          {field(
            "punchline",
            labels.punchline,
            <Textarea
              {...invalid("punchline")}
              value={draft.punchline}
              maxLength={5000}
              onChange={(e) => set("punchline", e.target.value)}
              placeholder={labels.punchlineHint}
              className="font-voice text-lg font-medium md:text-lg"
            />,
          )}
          {field(
            "callbacks",
            "Tags and callbacks",
            <Textarea
              {...invalid("callbacks")}
              value={draft.callbacks}
              maxLength={5000}
              onChange={(e) => set("callbacks", e.target.value)}
              placeholder="Extra laughs after the punchline, one per line"
            />,
          )}
          {field(
            "notes",
            "Notes",
            <Textarea
              {...invalid("notes")}
              value={draft.notes}
              maxLength={10000}
              onChange={(e) => set("notes", e.target.value)}
              placeholder="Delivery, pauses, what the room did"
            />,
          )}
        </div>

        <div className="space-y-6">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm">
              <span className="block text-muted">Stage time</span>
              {formatDuration(toNumber(draft.durationSec) || estimate)}
            </p>
            <LaughButton id={item.id} laughs={item.laughs} />
          </div>
          {field(
            "status",
            "Status",
            <NativeSelect
              {...invalid("status")}
              value={draft.status}
              onChange={(e) => set("status", e.target.value as Status)}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </NativeSelect>,
          )}
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">Laugh score</legend>
            <div className="grid grid-cols-5 gap-1.5">
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={draft.laughScore === n}
                  aria-label={`${n} out of 10`}
                  onClick={() => set("laughScore", draft.laughScore === n ? null : n)}
                  className={cn(
                    "h-11 rounded-md border text-sm tabular-nums md:h-8",
                    draft.laughScore !== null && n <= draft.laughScore
                      ? "border-cover bg-cover font-medium text-cover-ink"
                      : "border-border hover:bg-hover",
                  )}
                >
                  {n}
                </button>
              ))}
            </div>
          </fieldset>
          <div>
            <p className="mb-1.5 text-sm font-medium">Styles</p>
            <StylePicker value={draft.styles} onChange={(s) => set("styles", s)} />
          </div>
          {field(
            "tags",
            "Tags",
            <Input
              {...invalid("tags")}
              value={draft.tags}
              onChange={(e) => set("tags", e.target.value)}
              placeholder="office, clean"
            />,
          )}
          {field(
            "author",
            "Author",
            <Input {...invalid("author")} value={draft.author} maxLength={200} onChange={(e) => set("author", e.target.value)} />,
          )}
          {field(
            "source",
            "Source",
            <Input
              {...invalid("source")}
              value={draft.source}
              maxLength={500}
              onChange={(e) => set("source", e.target.value)}
              placeholder="Book, show or link"
            />,
          )}
          <div className="grid grid-cols-2 gap-3">
            {field(
              "year",
              "Year",
              <Input
                {...invalid("year")}
                type="number"
                inputMode="numeric"
                min={1}
                max={2200}
                value={draft.year}
                onChange={(e) => set("year", e.target.value)}
              />,
            )}
            {field(
              "durationSec",
              "Seconds",
              <Input
                {...invalid("durationSec")}
                type="number"
                inputMode="numeric"
                min={1}
                max={86400}
                value={draft.durationSec}
                onChange={(e) => set("durationSec", e.target.value)}
                placeholder={`${estimate} (est.)`}
              />,
            )}
          </div>
          <Setlists itemId={item.id} collections={collections} memberOf={memberOf} />
          <Button variant="danger" onClick={() => setConfirming(true)}>
            <Trash2 /> Delete
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Delete this item?"
        description="It is removed from the vault and from every setlist. This cannot be undone."
        action="Delete"
        onConfirm={() =>
          startTransition(async () => {
            const result = await deleteItem(item.id);
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            toast.success("Deleted");
            router.replace("/vault");
          })
        }
      />
    </>
  );
}

function Setlists({
  itemId,
  collections,
  memberOf,
}: {
  itemId: string;
  collections: { id: string; name: string }[];
  memberOf: string[];
}) {
  const [pending, startTransition] = useTransition();
  if (!collections.length) return null;
  return (
    <fieldset disabled={pending}>
      <legend className="mb-1 text-sm font-medium">Setlists</legend>
      {collections.map((c) => (
        <label key={c.id} className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm md:min-h-8">
          <input
            type="checkbox"
            checked={memberOf.includes(c.id)}
            className="size-4 accent-(--primary)"
            onChange={(e) => {
              const add = e.target.checked;
              startTransition(async () => {
                const result = add
                  ? await addToCollection(c.id, [itemId])
                  : await removeFromCollection(c.id, itemId);
                if (result.ok) toast.success(add ? `Added to ${c.name}` : `Removed from ${c.name}`);
                else toast.error(result.error);
              });
            }}
          />
          <span className="min-w-0 truncate">{c.name}</span>
        </label>
      ))}
    </fieldset>
  );
}
