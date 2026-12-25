import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingList } from "@/components/loading-list";
import { DemoStudio } from "@/demo/pages";

export const metadata: Metadata = { title: "Studio" };

export default function Page() {
  // The query string is only known in the browser.
  return (
    <Suspense fallback={<LoadingList />}>
      <DemoStudio />
    </Suspense>
  );
}
