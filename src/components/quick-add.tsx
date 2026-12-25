"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { FormatPicker, StylePicker } from "@/components/item-fields";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { FieldError, Input, Label, Textarea } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { FIELD_LABELS, itemName, type Format, type Style } from "@/lib/humor";
import { itemPath } from "@/lib/paths";
import { createItem } from "@/server/actions";
import { useUI } from "@/stores/ui";

export function QuickAdd() {
  const draft = useUI((s) => s.quickAdd);
  const close = useUI((s) => s.closeQuickAdd);
  return (
    <Dialog open={Boolean(draft)} onOpenChange={(open) => !open && close()}>
      <DialogContent title="Add to the vault">
        {draft ? <QuickAddForm initialSetup={draft.setup} onDone={close} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function QuickAddForm({ initialSetup, onDone }: { initialSetup: string; onDone: () => void }) {
  const router = useRouter();
  const [format, setFormat] = useState<Format>("ONE_LINER");
  const [title, setTitle] = useState("");
  const [setup, setSetup] = useState(initialSetup);
  const [punchline, setPunchline] = useState("");
  const [styles, setStyles] = useState<Style[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();
  const setupRef = useRef<HTMLTextAreaElement>(null);
  const labels = FIELD_LABELS[format];
  const titled = format !== "ONE_LINER" && format !== "MEME_CAPTION";

  function save(openStudio: boolean) {
    if (pending) return;
    if (!setup.trim()) {
      setErrors({ setup: "Write something here first" });
      setupRef.current?.focus();
      return;
    }
    startTransition(async () => {
      const result = await createItem({
        format,
        title: titled ? title : "",
        setup,
        punchline,
        styles,
      });
      if (!result.ok) {
        setErrors(result.fields ?? {});
        toast.error(result.error);
        return;
      }
      onDone();
      if (openStudio) router.push(itemPath(result.data.id));
      else {
        toast.success("Added to the vault", {
          description: itemName(result.data, 60),
          action: { label: "Open", onClick: () => router.push(itemPath(result.data.id)) },
        });
      }
    });
  }

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(e) => {
        e.preventDefault();
        save(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
          e.preventDefault();
          save(false);
        }
      }}
    >
      <div className="flex-1 space-y-4 overflow-y-auto px-5 pt-3 pb-4">
        <div>
          <Label htmlFor="qa-setup">{labels.setup}</Label>
          <Textarea
            id="qa-setup"
            ref={setupRef}
            autoFocus
            value={setup}
            onChange={(e) => setSetup(e.target.value)}
            placeholder={labels.setupHint}
            maxLength={5000}
            aria-invalid={Boolean(errors.setup)}
            aria-describedby={errors.setup ? "qa-setup-error" : undefined}
          />
          <FieldError id="qa-setup-error">{errors.setup}</FieldError>
        </div>
        <div>
          <Label htmlFor="qa-punchline">{labels.punchline}</Label>
          <Textarea
            id="qa-punchline"
            value={punchline}
            onChange={(e) => setPunchline(e.target.value)}
            placeholder={labels.punchlineHint}
            maxLength={5000}
            className="min-h-11 md:min-h-9"
          />
        </div>
        <FormatPicker value={format} onChange={setFormat} />
        {titled ? (
          <div>
            <Label htmlFor="qa-title">Title</Label>
            <Input
              id="qa-title"
              value={title}
              maxLength={200}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Optional"
            />
          </div>
        ) : null}
        <StylePicker value={styles} onChange={setStyles} />
      </div>
      <div className="flex items-center justify-end gap-2 border-t border-border px-5 py-3">
        <span className="mr-auto hidden items-center gap-1 text-sm text-muted md:flex">
          <Kbd>⌘/Ctrl</Kbd>
          <Kbd>Enter</Kbd>
        </span>
        <Button variant="ghost" disabled={pending} onClick={() => save(true)}>
          Add and open
        </Button>
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Adding…" : "Add"}
        </Button>
      </div>
    </form>
  );
}
