import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/page-header";
import { NewSetlistButton } from "@/components/setlist-form";
import { RunTime } from "@/components/run-time";
import { itemDuration } from "@/lib/humor";
import { plural } from "@/lib/utils";
import { getCollections } from "@/server/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Setlists" };

export default async function SetlistsPage() {
  const collections = await getCollections();
  return (
    <>
      <PageHeader title="Setlists">
        {collections.length ? <NewSetlistButton /> : null}
      </PageHeader>
      {collections.length ? (
        <ul className="divide-y divide-border border-y border-border">
          {collections.map((c) => (
            <li key={c.id}>
              <Link
                href={`/setlists/${c.id}`}
                className="-mx-2 grid gap-x-8 gap-y-3 rounded-md px-2 py-4 hover:bg-hover md:grid-cols-[minmax(0,1fr)_16rem] md:items-center"
              >
                <span className="min-w-0">
                  <span className="block font-voice text-lg font-semibold">{c.name}</span>
                  {c.description ? (
                    <span className="mt-0.5 line-clamp-2 text-sm text-muted">{c.description}</span>
                  ) : null}
                </span>
                <span className="text-sm">
                  <RunTime
                    seconds={c.items.reduce((sum, i) => sum + itemDuration(i), 0)}
                    target={c.targetSec}
                    prefix={plural(c.items.length, "item")}
                  />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="No setlists yet"
          text="Put items in running order and see how long the set takes on stage."
        >
          <NewSetlistButton primary />
        </EmptyState>
      )}
    </>
  );
}
