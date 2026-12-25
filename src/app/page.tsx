import type { Metadata } from "next";
import { DashboardView } from "@/components/dashboard-view";
import { getInsights } from "@/server/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  return <DashboardView data={await getInsights()} />;
}
