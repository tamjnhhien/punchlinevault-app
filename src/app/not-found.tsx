import Link from "next/link";
import { EmptyState } from "@/components/page-header";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <EmptyState title="Nothing here" text="This page does not exist, or what it showed was deleted.">
      <Button variant="primary" asChild>
        <Link href="/vault">Go to the vault</Link>
      </Button>
    </EmptyState>
  );
}
