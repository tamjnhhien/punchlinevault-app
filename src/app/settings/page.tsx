import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DataTransfer } from "@/components/data-transfer";
import { ShortcutList } from "@/components/keyboard-shortcuts";
import { PageHeader } from "@/components/page-header";
import { ThemePicker } from "@/components/theme-picker";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" />
      <div className="divide-y divide-border border-t border-border">
        <Section title="Appearance" text="Saved in this browser.">
          <ThemePicker />
        </Section>
        <Section
          title="Data"
          text="A backup holds every item and setlist. JSON and CSV files can both be imported again."
        >
          <DataTransfer />
        </Section>
        <Section title="Keyboard shortcuts" text="They pause while you type in a field.">
          <ShortcutList />
        </Section>
      </div>
    </>
  );
}

function Section({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-10 gap-y-4 py-6 md:grid-cols-[14rem_minmax(0,1fr)]">
      <div>
        <h2 className="font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-muted">{text}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
