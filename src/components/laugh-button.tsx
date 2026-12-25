"use client";

import { Laugh } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { addLaugh } from "@/server/actions";

export function LaughButton({
  id,
  laughs,
  onCounted,
  className,
}: {
  id: string;
  laughs: number;
  /** For callers holding their own copy of the item instead of server props. */
  onCounted?: (laughs: number) => void;
  className?: string;
}) {
  const [, startTransition] = useTransition();
  const [shown, bump] = useOptimistic(laughs, (n: number, by: number) => n + by);

  function add() {
    startTransition(async () => {
      bump(1);
      const result = await addLaugh(id);
      if (!result.ok) toast.error(result.error);
      else if (onCounted) startTransition(() => onCounted(result.data));
    });
  }

  return (
    <button
      type="button"
      onClick={add}
      aria-label={`+1 Laugh, ${shown} so far`}
      className={cn(
        "group inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border border-border bg-raised px-3 text-sm font-medium tabular-nums transition-[background-color,scale] hover:bg-cover-soft active:scale-95 md:h-8",
        className,
      )}
    >
      <Laugh aria-hidden className="size-4 transition-transform group-active:-rotate-12" />
      <span aria-hidden>
        <span className="mr-1.5">+1</span>
        <span className="text-muted">{shown}</span>
      </span>
    </button>
  );
}
