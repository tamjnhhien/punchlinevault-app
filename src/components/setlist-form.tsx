"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { FieldError, Input, Label, Textarea } from "@/components/ui/input";
import { setlistPath } from "@/lib/paths";
import { createCollection, updateCollection } from "@/server/actions";

export function NewSetlistButton({ primary }: { primary?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={primary ? "primary" : "outline"} onClick={() => setOpen(true)}>
        <Plus />
        New setlist
      </Button>
      <SetlistDialog
        open={open}
        onOpenChange={setOpen}
        onCreated={(id) => router.push(setlistPath(id))}
      />
    </>
  );
}

type Existing = { id: string; name: string; description: string; targetSec: number | null };

export function SetlistDialog({
  open,
  onOpenChange,
  existing,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existing?: Existing;
  onCreated?: (id: string) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={existing ? "Edit setlist" : "New setlist"} className="md:max-w-md">
        <SetlistForm
          existing={existing}
          onDone={(id) => {
            onOpenChange(false);
            if (id) onCreated?.(id);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

function SetlistForm({ existing, onDone }: { existing?: Existing; onDone: (id?: string) => void }) {
  const [name, setName] = useState(existing?.name ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [minutes, setMinutes] = useState(
    existing?.targetSec ? String(Math.round((existing.targetSec / 60) * 100) / 100) : "",
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const input = {
      name,
      description,
      targetSec: minutes.trim() ? Math.round(Number(minutes) * 60) : null,
    };
    startTransition(async () => {
      const result = existing
        ? await updateCollection(existing.id, input)
        : await createCollection(input);
      if (!result.ok) {
        setErrors(result.fields ?? {});
        if (!result.fields) toast.error(result.error);
        return;
      }
      toast.success(existing ? "Setlist saved" : "Setlist created");
      onDone(result.data?.id);
    });
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-col">
      <div className="space-y-4 overflow-y-auto px-5 pt-3 pb-4">
        <div>
          <Label htmlFor="set-name">Name</Label>
          <Input
            id="set-name"
            autoFocus
            value={name}
            maxLength={120}
            onChange={(e) => setName(e.target.value)}
            placeholder="5-minute open mic"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "set-name-error" : undefined}
          />
          <FieldError id="set-name-error">{errors.name}</FieldError>
        </div>
        <div>
          <Label htmlFor="set-target">Target length in minutes</Label>
          <Input
            id="set-target"
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
            placeholder="Optional"
            aria-invalid={Boolean(errors.targetSec)}
            aria-describedby={errors.targetSec ? "set-target-error" : undefined}
          />
          <FieldError id="set-target-error">
            {errors.targetSec ? "Use a length between 1 second and 24 hours" : undefined}
          </FieldError>
        </div>
        <div>
          <Label htmlFor="set-description">Description</Label>
          <Textarea
            id="set-description"
            value={description}
            maxLength={1000}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional"
          />
        </div>
      </div>
      <div className="flex justify-end border-t border-border px-5 py-3">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Saving…" : existing ? "Save setlist" : "Create setlist"}
        </Button>
      </div>
    </form>
  );
}
