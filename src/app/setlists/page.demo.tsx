import type { Metadata } from "next";
import { DemoSetlists } from "@/demo/pages";

export const metadata: Metadata = { title: "Setlists" };

export default function Page() {
  return <DemoSetlists />;
}
