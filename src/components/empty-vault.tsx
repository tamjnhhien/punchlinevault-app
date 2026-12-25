"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { EmptyState } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { plural } from "@/lib/utils";
import { loadSampleContent } from "@/server/actions";
import { useUI } from "@/stores/ui";

export function EmptyVault() {
  const openQuickAdd = useUI((s) => s.openQuickAdd);
  const [pending, startTransition] = useTransition();
  return (
    <EmptyState
      title="No jokes yet"
      text="Write your first setup, or load a sample set to see how the vault works."
    >
      <Button variant="primary" onClick={() => openQuickAdd()}>
        Add your first joke
      </Button>
      <Button
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await loadSampleContent();
            if (result.ok) toast.success(`Added ${plural(result.data, "sample item")}`);
            else toast.error(result.error);
          })
        }
      >
        {pending ? "Loading…" : "Load samples"}
      </Button>
    </EmptyState>
  );
}
