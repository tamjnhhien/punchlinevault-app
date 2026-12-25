"use client";

import { Archive, CircleCheckBig, CircleDashed, CircleDotDashed } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { STATUSES, STATUS_LABEL, type Status } from "@/lib/humor";
import { cn } from "@/lib/utils";
import { setItemStatus } from "@/server/actions";

const ICON = {
  IDEA: CircleDashed,
  TESTING: CircleDotDashed,
  STAGE_READY: CircleCheckBig,
  ARCHIVED: Archive,
} as const;
const COLOR = {
  IDEA: "text-status-idea",
  TESTING: "text-status-testing",
  STAGE_READY: "text-status-ready",
  ARCHIVED: "text-status-idea",
} as const;

export function StatusIcon({ status, className }: { status: Status; className?: string }) {
  const Icon = ICON[status];
  return <Icon aria-hidden className={cn("size-4 shrink-0", COLOR[status], className)} />;
}

export function StatusMenu({ id, status }: { id: string; status: Status }) {
  const [, startTransition] = useTransition();
  const [shown, setShown] = useOptimistic(status);

  function change(next: string) {
    if (next === shown) return;
    startTransition(async () => {
      setShown(next as Status);
      const result = await setItemStatus(id, next);
      if (result.ok) toast.success(`Moved to ${STATUS_LABEL[next as Status]}`);
      else toast.error(result.error);
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Status: ${STATUS_LABEL[shown]}. Change status`}
        title={STATUS_LABEL[shown]}
        className="flex size-11 shrink-0 items-center justify-center rounded-md hover:bg-hover md:size-8"
      >
        <StatusIcon status={shown} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuRadioGroup value={shown} onValueChange={change}>
          {STATUSES.map((s) => (
            <DropdownMenuRadioItem key={s} value={s}>
              <StatusIcon status={s} />
              {STATUS_LABEL[s]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
