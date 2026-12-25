import type { Metadata } from "next";
import Link from "next/link";
import { BreakdownBars } from "@/components/breakdown-bars";
import { EmptyVault } from "@/components/empty-vault";
import { PageHeader } from "@/components/page-header";
import type { ActivityType } from "@/generated/prisma/enums";
import { FORMAT_LABEL } from "@/lib/humor";
import { plural, timeAgo } from "@/lib/utils";
import { getInsights, type Insights } from "@/server/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Dashboard" };

const VERB: Record<ActivityType, string> = {
  ITEM_CREATED: "Added",
  ITEM_UPDATED: "Edited",
  ITEM_DELETED: "Deleted",
  STATUS_CHANGED: "Moved",
  LAUGHED: "Laughed at",
  COLLECTION_CREATED: "Created setlist",
  COLLECTION_UPDATED: "Edited setlist",
  COLLECTION_DELETED: "Deleted setlist",
  IMPORTED: "Imported",
};

export default async function DashboardPage() {
  const data = await getInsights();
  if (!data.total) {
    return (
      <>
        <PageHeader title="Dashboard" />
        <EmptyVault />
      </>
    );
  }
  const ready = data.byStatus.find((s) => s.key === "STAGE_READY")?.count ?? 0;
  return (
    <>
      <PageHeader title="Dashboard" />
      <dl className="grid grid-cols-2 border-y border-border md:grid-cols-4">
        <Stat label="In the vault" value={data.total.toLocaleString("en")} note={plural(data.collectionCount, "setlist")} />
        <Stat
          label="Average score"
          value={data.averageScore === null ? "None yet" : data.averageScore.toFixed(1)}
          note={data.averageScore === null ? "Score an item to see this" : `out of 10, ${data.scoredCount} scored`}
        />
        <Stat label="Laughs" value={data.laughs.toLocaleString("en")} note="all time" />
        <Stat label="Stage-ready" value={ready.toLocaleString("en")} note={`${Math.round((ready / data.total) * 100)}% of the vault`} />
      </dl>

      <div className="mt-8 grid gap-x-12 gap-y-9 md:grid-cols-2">
        <Section title="By format">
          <BreakdownBars kind="format" data={data.byFormat} total={data.total} />
        </Section>
        <Section title="By style" note="An item can have several styles">
          <BreakdownBars kind="style" data={data.byStyle} total={data.total} />
        </Section>
        <Section title="Most laughs">
          <TopItems items={data.top} />
        </Section>
        <Section title="Recent activity">
          <Activity entries={data.activity} />
        </Section>
      </div>
    </>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="py-4 pr-4 [&:nth-child(n+3)]:border-t [&:nth-child(n+3)]:border-border md:[&:nth-child(n+3)]:border-t-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd>
        <span className="block font-voice text-2xl font-semibold">{value}</span>
        <span className="text-sm text-muted">{note}</span>
      </dd>
    </div>
  );
}

function Section({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="min-w-0">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h2 className="font-semibold">{title}</h2>
        {note ? <p className="text-sm text-muted">{note}</p> : null}
      </div>
      {children}
    </section>
  );
}

function TopItems({ items }: { items: Insights["top"] }) {
  if (!items.length) {
    return <p className="py-2 text-sm text-muted">Press +1 on a joke that lands and it shows up here.</p>;
  }
  return (
    <ol className="divide-y divide-border">
      {items.map((item) => (
        <li key={item.id}>
          <Link
            href={`/vault/${item.id}`}
            className="-mx-2 flex min-h-12 items-center gap-3 rounded-md px-2 text-sm hover:bg-hover"
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate">{item.name}</span>
              <span className="text-xs text-muted">{FORMAT_LABEL[item.format]}</span>
            </span>
            <span className="font-medium tabular-nums">{item.laughs.toLocaleString("en")}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

function Activity({ entries }: { entries: Insights["activity"] }) {
  if (!entries.length) return <p className="py-2 text-sm text-muted">Nothing has happened yet.</p>;
  return (
    <ul className="divide-y divide-border">
      {entries.map((entry) => {
        const href = entry.itemId
          ? `/vault/${entry.itemId}`
          : entry.collectionId
            ? `/setlists/${entry.collectionId}`
            : null;
        return (
          <li key={entry.id} className="flex min-h-12 items-center gap-3 text-sm">
            <p className="min-w-0 flex-1 truncate">
              <span className="text-muted">{VERB[entry.type]} </span>
              {href ? (
                <Link href={href} className="inline-flex min-h-11 items-center hover:underline">
                  {entry.subject}
                </Link>
              ) : (
                entry.subject
              )}
              {entry.count > 1 ? <span className="text-muted"> ({entry.count} times)</span> : null}
              {entry.type === "STATUS_CHANGED" ? (
                <span className="text-muted"> to {entry.detail}</span>
              ) : entry.detail ? (
                <span className="text-muted"> ({entry.detail})</span>
              ) : null}
            </p>
            <time dateTime={entry.createdAt} className="shrink-0 text-xs text-muted">
              {timeAgo(entry.createdAt)}
            </time>
          </li>
        );
      })}
    </ul>
  );
}
