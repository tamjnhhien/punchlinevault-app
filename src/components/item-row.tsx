"use client";

import { Ellipsis, ListPlus, Maximize2, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { LaughButton } from "@/components/laugh-button";
import { Callbacks, Punchline } from "@/components/punchline";
import { StatusMenu } from "@/components/status";
import { ConfirmDialog } from "@/components/ui/confirm";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  FORMAT_LABEL,
  formatDuration,
  itemDuration,
  itemName,
  type HumorItemDTO,
} from "@/lib/humor";
import { itemPath } from "@/lib/paths";
import { addToCollection, deleteItem } from "@/server/actions";
import { useUI } from "@/stores/ui";

export function ItemRow({
  item,
  collections,
  defaultRevealed,
}: {
  item: HumorItemDTO;
  collections: { id: string; name: string }[];
  defaultRevealed: boolean;
}) {
  const router = useRouter();
  const openQueue = useUI((s) => s.openQueue);
  const [revealed, setRevealed] = useState(defaultRevealed);
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  const add = (collectionId: string, name: string) =>
    startTransition(async () => {
      const result = await addToCollection(collectionId, [item.id]);
      if (!result.ok) toast.error(result.error);
      else if (result.data) toast.success(`Added to ${name}`);
      else toast.info(`Already in ${name}`);
    });

  const remove = () =>
    startTransition(async () => {
      const result = await deleteItem(item.id);
      if (result.ok) toast.success("Deleted");
      else toast.error(result.error);
    });

  return (
    <li
      aria-busy={pending}
      className="grid grid-cols-[2.75rem_minmax(0,1fr)] gap-x-1 py-3 aria-busy:opacity-60 md:grid-cols-[2rem_minmax(0,1fr)_auto] md:gap-x-3 md:py-4"
    >
      <StatusMenu id={item.id} status={item.status} />
      <div className="min-w-0">
        <Link href={itemPath(item.id)} className="group flex min-h-11 flex-col justify-center rounded-md py-2 md:min-h-0 md:py-1">
          {item.title ? (
            <span className="mb-0.5 block text-sm font-medium text-muted">{item.title}</span>
          ) : null}
          <span className="line-clamp-4 font-voice text-lg leading-snug font-medium text-pretty decoration-1 underline-offset-4 group-hover:underline">
            {item.setup}
          </span>
        </Link>
        <Punchline
          text={item.punchline}
          format={item.format}
          revealed={revealed}
          onToggle={() => setRevealed(!revealed)}
          className="font-voice text-lg font-medium"
        />
        {revealed && item.callbacks ? (
          <div className="mt-2 mb-3 text-sm animate-fade">
            <Callbacks text={item.callbacks} />
          </div>
        ) : null}
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
          <span>{FORMAT_LABEL[item.format]}</span>
          {item.laughScore ? <span>Score {item.laughScore}/10</span> : null}
          <span>{formatDuration(itemDuration(item))}</span>
          {item.author ? <span>{item.author}</span> : null}
          {item.styles.map((s) => (
            <span key={s} className="rounded border border-border px-1.5 text-xs leading-5">
              {s}
            </span>
          ))}
          {item.tags.map((t) => (
            <span key={t}>#{t}</span>
          ))}
        </p>
      </div>

      <div className="col-start-2 mt-2 flex items-center gap-1 md:col-start-3 md:mt-0 md:items-start">
        <LaughButton id={item.id} laughs={item.laughs} />
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={`More actions for ${itemName(item, 40)}`}
            className="flex size-11 items-center justify-center rounded-md text-muted hover:bg-hover hover:text-foreground md:size-8"
          >
            <Ellipsis className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => openQueue("Practice", [item])}>
              <Maximize2 /> Practice
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => router.push(itemPath(item.id))}>
              <Pencil /> Edit
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Add to setlist</DropdownMenuLabel>
            {collections.length ? (
              collections.map((c) => (
                <DropdownMenuItem key={c.id} onSelect={() => add(c.id, c.name)}>
                  <ListPlus /> <span className="max-w-56 truncate">{c.name}</span>
                </DropdownMenuItem>
              ))
            ) : (
              <DropdownMenuItem onSelect={() => router.push("/setlists")}>
                <ListPlus /> Create a setlist first
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-danger" onSelect={() => setConfirming(true)}>
              <Trash2 /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Delete this item?"
        description={`“${itemName(item, 70)}” is removed from the vault and from every setlist. This cannot be undone.`}
        action="Delete"
        onConfirm={remove}
      />
    </li>
  );
}
