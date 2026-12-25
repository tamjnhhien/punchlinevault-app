"use client";

import { Download, FileUp } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { StatusIcon } from "@/components/status";
import { Button } from "@/components/ui/button";
import { FORMAT_LABEL } from "@/lib/humor";
import type { OnExisting } from "@/lib/import-plan";
import { MAX_IMPORT_BYTES } from "@/lib/portability";
import { cn, plural } from "@/lib/utils";
import type { ImportPreview } from "@/server/import";

type Kind = "json" | "csv";
type Loaded = { name: string; kind: Kind; content: string; preview: ImportPreview };

async function post<T>(body: object): Promise<T> {
  let response: Response;
  try {
    response = await fetch("/api/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("No connection. Your vault is unchanged.");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "The vault changed since the preview. Choose the file again.");
  return data as T;
}

export function DataTransfer() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"reading" | "importing" | null>(null);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [onExisting, setOnExisting] = useState<OnExisting>("skip");

  async function read(file: File) {
    setLoaded(null);
    setProblem(null);
    const kind = file.name.toLowerCase().endsWith(".json")
      ? "json"
      : file.name.toLowerCase().endsWith(".csv")
        ? "csv"
        : null;
    if (!kind) return setProblem("Choose a .json or .csv file.");
    if (file.size > MAX_IMPORT_BYTES) return setProblem("This file is over 4 MB. Split it into smaller files.");
    setBusy("reading");
    try {
      const content = await file.text();
      const preview = await post<ImportPreview>({ kind, content, mode: "preview" });
      setLoaded({ name: file.name, kind, content, preview });
    } catch (error) {
      setProblem((error as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function commit() {
    if (!loaded) return;
    setBusy("importing");
    try {
      const { written } = await post<{ written: number }>({
        kind: loaded.kind,
        content: loaded.content,
        mode: "commit",
        onExisting,
      });
      toast.success(`Imported ${plural(written, "record")}`);
      setLoaded(null);
      router.refresh();
    } catch (error) {
      setProblem((error as Error).message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <Button asChild>
          <a href="/api/export?format=json" download>
            <Download /> Export JSON
          </a>
        </Button>
        <Button asChild>
          <a href="/api/export?format=csv" download>
            <Download /> Export CSV
          </a>
        </Button>
        <Button disabled={busy !== null} onClick={() => input.current?.click()}>
          <FileUp /> {busy === "reading" ? "Checking file…" : "Import a file"}
        </Button>
        <input
          ref={input}
          type="file"
          accept=".json,.csv,application/json,text/csv"
          aria-label="File to import"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = ""; // Lets the same file be chosen again after fixing it.
            if (file) void read(file);
          }}
        />
      </div>

      {problem ? (
        <p role="alert" className="text-sm text-danger">
          {problem}
        </p>
      ) : null}
      {loaded ? (
        <Preview
          loaded={loaded}
          onExisting={onExisting}
          setOnExisting={setOnExisting}
          importing={busy === "importing"}
          onImport={commit}
          onCancel={() => setLoaded(null)}
        />
      ) : null}
    </div>
  );
}

function Preview({
  loaded,
  onExisting,
  setOnExisting,
  importing,
  onImport,
  onCancel,
}: {
  loaded: Loaded;
  onExisting: OnExisting;
  setOnExisting: (value: OnExisting) => void;
  importing: boolean;
  onImport: () => void;
  onCancel: () => void;
}) {
  const { errors, items, collections, sample } = loaded.preview;

  if (errors.length) {
    return (
      <section aria-label="Import problems" className="rounded-lg border border-danger p-4">
        <h3 role="alert" className="font-semibold">
          {errors.length >= 100 ? "100 or more problems" : plural(errors.length, "problem")} in {loaded.name}
        </h3>
        <p className="mt-1 text-sm text-muted">
          Nothing was imported. Fix these in the file, then choose it again.
        </p>
        <ul className="mt-3 max-h-80 divide-y divide-border overflow-y-auto text-sm">
          {errors.map((e, i) => (
            <li key={i} className="grid gap-x-4 py-2 md:grid-cols-[9rem_8rem_minmax(0,1fr)]">
              <span className="font-medium">{e.where}</span>
              <span className="break-words text-muted">{e.field}</span>
              <span className="break-words">{e.message}</span>
            </li>
          ))}
        </ul>
        <Button className="mt-3" onClick={onCancel}>
          Dismiss
        </Button>
      </section>
    );
  }

  const existing = items.existing + collections.existing;
  const created = items.created + collections.created;
  const writes = created + (onExisting === "update" ? existing : 0);
  return (
    <section aria-label="Import preview" className="rounded-lg border border-border p-4">
      <h3 className="font-semibold break-words">Preview of {loaded.name}</h3>
      <p className="mt-1 text-sm text-muted">Nothing has been saved yet.</p>
      <table className="mt-3 w-full max-w-sm text-sm">
        <thead className="text-left text-muted">
          <tr>
            <th className="py-1 font-normal" />
            <th className="py-1 text-right font-normal">New</th>
            <th className="py-1 text-right font-normal">Already in vault</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          <tr>
            <th className="py-1 text-left font-normal">Items</th>
            <td className="text-right">{items.created}</td>
            <td className="text-right">{items.existing}</td>
          </tr>
          <tr>
            <th className="py-1 text-left font-normal">Setlists</th>
            <td className="text-right">{collections.created}</td>
            <td className="text-right">{collections.existing}</td>
          </tr>
        </tbody>
      </table>

      {sample.length ? (
        <ul className="mt-3 divide-y divide-border border-y border-border text-sm">
          {sample.map((s, i) => (
            <li key={i} className="flex min-h-10 items-center gap-2.5">
              <StatusIcon status={s.status} />
              <span className="min-w-0 flex-1 truncate">{s.name}</span>
              <span className="hidden shrink-0 text-muted sm:inline">{FORMAT_LABEL[s.format]}</span>
              <span className={cn("shrink-0", s.isNew ? "font-medium" : "text-muted")}>
                {s.isNew ? "New" : "In vault"}
              </span>
            </li>
          ))}
          {items.created + items.existing > sample.length ? (
            <li className="py-2.5 text-muted">
              and {plural(items.created + items.existing - sample.length, "more item")}
            </li>
          ) : null}
        </ul>
      ) : null}

      {existing ? (
        <fieldset className="mt-4 text-sm">
          <legend className="font-medium">Records already in your vault</legend>
          {(
            [
              ["skip", "Keep mine, skip those"],
              ["update", "Overwrite mine with the file"],
            ] as const
          ).map(([value, label]) => (
            <label key={value} className="flex min-h-11 cursor-pointer items-center gap-2.5 md:min-h-8">
              <input
                type="radio"
                name="on-existing"
                className="size-4 accent-(--primary)"
                checked={onExisting === value}
                onChange={() => setOnExisting(value)}
              />
              {label}
            </label>
          ))}
        </fieldset>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button variant="primary" disabled={!writes || importing} onClick={onImport}>
          {importing ? "Importing…" : writes ? `Import ${plural(writes, "record")}` : "Nothing to import"}
        </Button>
        <Button variant="ghost" disabled={importing} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </section>
  );
}
