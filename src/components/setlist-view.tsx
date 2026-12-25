"use client";

import { ArrowDown, ArrowLeft, ArrowUp, Pencil, Play, Plus, Search, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { EmptyState } from "@/components/page-header";
import { RunTime } from "@/components/run-time";
import { SetlistDialog } from "@/components/setlist-form";
import { StatusIcon } from "@/components/status";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  FORMAT_LABEL,
  NO_FILTERS,
  formatDuration,
  itemDuration,
  itemName,
  matchesFilters,
  type HumorItemDTO,
} from "@/lib/humor";
import { itemPath } from "@/lib/paths";
import { plural } from "@/lib/utils";
import {
  addToCollection,
  deleteCollection,
  removeFromCollection,
  reorderCollection,
} from "@/server/actions";
import type { CollectionDTO } from "@/server/queries";
import { useUI } from "@/stores/ui";

export function SetlistView({
  collection,
  vault,
}: {
  collection: CollectionDTO;
  vault: HumorItemDTO[];
}) {
  const router = useRouter();
  const openQueue = useUI((s) => s.openQueue);
  const [, startTransition] = useTransition();
  const [items, setItems] = useOptimistic(collection.items);
  const [dialog, setDialog] = useState<"edit" | "add" | "delete" | null>(null);

  const move = (index: number, by: -1 | 1) => {
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(index + by, 0, moved);
    startTransition(async () => {
      setItems(next);
      const result = await reorderCollection(collection.id, next.map((i) => i.id));
      if (!result.ok) toast.error(result.error);
    });
  };
  const remove = (item: HumorItemDTO) =>
    startTransition(async () => {
      setItems(items.filter((i) => i.id !== item.id));
      const result = await removeFromCollection(collection.id, item.id);
      if (result.ok) toast.success("Removed from the setlist");
      else toast.error(result.error);
    });

  // Start time of each item, so a comic knows where they should be on the clock.
  const starts = items.map((_, i) =>
    items.slice(0, i).reduce((sum, item) => sum + itemDuration(item), 0),
  );
  const total = items.reduce((sum, item) => sum + itemDuration(item), 0);

  return (
    <>
      <div className="mb-2 flex items-center justify-between">
        <Button variant="ghost" className="-ml-3" asChild>
          <Link href="/setlists">
            <ArrowLeft /> Setlists
          </Link>
        </Button>
        <div className="flex">
          <Button variant="ghost" size="icon" aria-label="Edit setlist" onClick={() => setDialog("edit")}>
            <Pencil />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Delete setlist" onClick={() => setDialog("delete")}>
            <Trash2 />
          </Button>
        </div>
      </div>
      <div className="grid gap-5 border-b border-border pb-5 md:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0">
          <h1 className="font-voice text-3xl font-semibold tracking-tight break-words">
            {collection.name}
          </h1>
          {collection.description ? (
            <p className="mt-1.5 whitespace-pre-line text-muted">{collection.description}</p>
          ) : null}
          <div className="mt-4 flex gap-2">
            <Button
              variant="primary"
              disabled={!items.length}
              onClick={() => openQueue(collection.name, items)}
            >
              <Play /> Rehearse
            </Button>
            <Button onClick={() => setDialog("add")}>
              <Plus /> Add items
            </Button>
          </div>
        </div>
        <RunTime seconds={total} target={collection.targetSec} prefix={plural(items.length, "item")} />
      </div>

      {items.length ? (
        <ol className="divide-y divide-border">
          {items.map((item, i) => (
            <li
              key={item.id}
              className="grid grid-cols-[3rem_minmax(0,1fr)] items-center gap-x-2 py-2 md:grid-cols-[3.5rem_minmax(0,1fr)_auto]"
            >
              <span className="text-sm text-muted tabular-nums" title="Starts at">
                {clock(starts[i])}
              </span>
              <Link href={itemPath(item.id)} className="block min-w-0 rounded-md py-2 hover:underline">
                <span className="line-clamp-2 font-medium">{itemName(item, 140)}</span>
                <span className="text-sm text-muted">
                  {FORMAT_LABEL[item.format]}, {formatDuration(itemDuration(item))}
                </span>
              </Link>
              <div className="col-start-2 -ml-3 flex md:col-start-3 md:ml-0">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Move ${itemName(item, 40)} up`}
                  disabled={i === 0}
                  onClick={() => move(i, -1)}
                >
                  <ArrowUp />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Move ${itemName(item, 40)} down`}
                  disabled={i === items.length - 1}
                  onClick={() => move(i, 1)}
                >
                  <ArrowDown />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove ${itemName(item, 40)}`}
                  onClick={() => remove(item)}
                >
                  <X />
                </Button>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <div className="mt-6">
          <EmptyState title="This setlist is empty" text="Pick items from the vault, then put them in running order.">
            <Button variant="primary" onClick={() => setDialog("add")}>
              <Plus /> Add items
            </Button>
          </EmptyState>
        </div>
      )}

      <SetlistDialog
        open={dialog === "edit"}
        onOpenChange={(open) => setDialog(open ? "edit" : null)}
        existing={collection}
      />
      <Dialog open={dialog === "add"} onOpenChange={(open) => setDialog(open ? "add" : null)}>
        <DialogContent title="Add items" className="h-[85dvh] md:h-[70vh]">
          <ItemPicker
            collectionId={collection.id}
            candidates={vault.filter(
              (v) => v.status !== "ARCHIVED" && !collection.items.some((i) => i.id === v.id),
            )}
            onDone={() => setDialog(null)}
          />
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={dialog === "delete"}
        onOpenChange={(open) => setDialog(open ? "delete" : null)}
        title="Delete this setlist?"
        description="The items stay in your vault. Only the setlist and its order are deleted."
        action="Delete setlist"
        onConfirm={() =>
          startTransition(async () => {
            const result = await deleteCollection(collection.id);
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            toast.success("Setlist deleted");
            router.replace("/setlists");
          })
        }
      />
    </>
  );
}

function clock(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = String(sec % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

function ItemPicker({
  collectionId,
  candidates,
  onDone,
}: {
  collectionId: string;
  candidates: HumorItemDTO[];
  onDone: () => void;
}) {
  const [query, setQuery] = useState("");
  // An array, so items join the setlist in the order they were picked.
  const [picked, setPicked] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();
  const matches = candidates.filter((c) => matchesFilters(c, { ...NO_FILTERS, query }));
  const shown = matches.slice(0, 100);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative px-5 pt-3 pb-2">
        <Search aria-hidden className="absolute top-1/2 left-8 size-4 -translate-y-1/3 text-muted" />
        <Input
          type="search"
          autoFocus
          aria-label="Search the vault"
          placeholder="Search the vault"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-9"
        />
      </div>
      <ul className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        {shown.map((item) => (
          <li key={item.id}>
            <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-md px-2 py-1.5 text-sm hover:bg-hover">
              <input
                type="checkbox"
                className="size-4 shrink-0 accent-(--primary)"
                checked={picked.includes(item.id)}
                onChange={(e) =>
                  setPicked(
                    e.target.checked ? [...picked, item.id] : picked.filter((id) => id !== item.id),
                  )
                }
              />
              <StatusIcon status={item.status} />
              <span className="line-clamp-2 min-w-0 flex-1">{itemName(item, 120)}</span>
              <span className="shrink-0 text-muted tabular-nums">
                {formatDuration(itemDuration(item))}
              </span>
            </label>
          </li>
        ))}
        {matches.length > shown.length ? (
          <li className="px-2 py-3 text-sm text-muted">
            Search to narrow down {plural(matches.length - shown.length, "more item")}.
          </li>
        ) : null}
        {!matches.length ? (
          <li className="px-2 py-8 text-center text-sm text-muted">
            {candidates.length
              ? "Nothing in the vault matches that search."
              : "Everything in the vault is already in this setlist."}
          </li>
        ) : null}
      </ul>
      <div className="flex justify-end border-t border-border px-5 py-3">
        <Button
          variant="primary"
          disabled={!picked.length || pending}
          onClick={() =>
            startTransition(async () => {
              const result = await addToCollection(collectionId, picked);
              if (!result.ok) {
                toast.error(result.error);
                return;
              }
              toast.success(`Added ${plural(result.data, "item")}`);
              onDone();
            })
          }
        >
          {pending ? "Adding…" : picked.length ? `Add ${plural(picked.length, "item")}` : "Add items"}
        </Button>
      </div>
    </div>
  );
}
