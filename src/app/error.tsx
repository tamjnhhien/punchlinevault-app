"use client";

import { useEffect } from "react";
import { EmptyState } from "@/components/page-header";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div role="alert">
      <EmptyState
        title="This page could not load"
        text="The vault did not respond. Your data is safe. If this keeps happening, check that DATABASE_URL is right and that migrations have run."
      >
        <Button variant="primary" onClick={() => retry()}>
          Try again
        </Button>
      </EmptyState>
    </div>
  );
}
