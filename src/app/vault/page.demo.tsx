import type { Metadata } from "next";
import { DemoVault } from "@/demo/pages";

export const metadata: Metadata = { title: "Vault" };

export default function Page() {
  return <DemoVault />;
}
