import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingList } from "@/components/loading-list";
import { DemoSetlist } from "@/demo/pages";

export const metadata: Metadata = { title: "Setlist" };

export default function Page() {
  // The query string is only known in the browser.
  return (
    <Suspense fallback={<LoadingList />}>
      <DemoSetlist />
    </Suspense>
  );
}
