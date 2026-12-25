"use client";

import { AlertDialog as Primitive } from "radix-ui";
import { buttonVariants } from "./button";

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  action,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  action: string;
  onConfirm: () => void;
}) {
  return (
    <Primitive.Root open={open} onOpenChange={onOpenChange}>
      <Primitive.Portal>
        <Primitive.Overlay className="fixed inset-0 z-50 bg-black/45 animate-fade" />
        <Primitive.Content className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-1/2 rounded-xl border border-border bg-raised p-5 shadow-2xl animate-pop">
          <Primitive.Title className="font-semibold">{title}</Primitive.Title>
          <Primitive.Description className="mt-2 text-sm text-muted">
            {description}
          </Primitive.Description>
          <div className="mt-5 flex justify-end gap-2">
            <Primitive.Cancel className={buttonVariants({ variant: "outline" })}>
              Cancel
            </Primitive.Cancel>
            <Primitive.Action className={buttonVariants({ variant: "danger" })} onClick={onConfirm}>
              {action}
            </Primitive.Action>
          </div>
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}
