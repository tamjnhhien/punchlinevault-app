/** Same functions as src/lib/api.ts, answered from this browser's storage. */
import type { ComponentProps } from "react";
import type { Filters, HumorItemDTO } from "@/lib/humor";
import { drawItem } from "@/lib/insights";
import { planImport, toPreview, type OnExisting } from "@/lib/import-plan";
import { parseCsv, parseJson, toCsv, toJson } from "@/lib/portability";
import { log } from "./actions";
import { readVault, writeVault, type Vault } from "./store";

export async function fetchItems(_signal: AbortSignal) {
  return readVault().items;
}

export async function drawRandom(filters: Filters, seen: string[], _signal: AbortSignal) {
  return drawItem(readVault().items, filters, seen);
}

function plan(kind: "json" | "csv", content: string) {
  return planImport(kind === "json" ? parseJson(content) : parseCsv(content), readVault());
}

export async function previewFile(kind: "json" | "csv", content: string) {
  return toPreview(plan(kind, content));
}

export async function commitFile(kind: "json" | "csv", content: string, onExisting: OnExisting) {
  const { errors, items, collections } = plan(kind, content);
  if (errors.length) throw new Error("The vault changed since the preview. Choose the file again.");

  const wanted = <T extends { existingId: string | null }>(list: T[]) =>
    list.filter((x) => !x.existingId || onExisting === "update");
  const now = new Date().toISOString();
  const vault = readVault();
  const oldItems = new Map(vault.items.map((i) => [i.id, i]));
  const oldLists = new Map(vault.collections.map((c) => [c.id, c]));

  const newItems = wanted(items).map(({ data, existingId }): HumorItemDTO => {
    const old = existingId ? oldItems.get(existingId) : undefined;
    return {
      ...data,
      id: existingId ?? data.id ?? crypto.randomUUID(),
      tags: [...new Set(data.tags)],
      createdAt: data.createdAt ?? old?.createdAt ?? now,
      updatedAt: data.updatedAt ?? now,
    };
  });
  const newLists = wanted(collections).map(({ data, existingId }): Vault["collections"][number] => {
    const old = existingId ? oldLists.get(existingId) : undefined;
    return {
      ...data,
      id: existingId ?? data.id ?? crypto.randomUUID(),
      itemIds: [...new Set(data.itemIds)],
      createdAt: data.createdAt ?? old?.createdAt ?? now,
    };
  });
  const merge = <T extends { id: string }>(old: Map<string, T>, add: T[]) => [
    ...new Map([...old, ...add.map((x) => [x.id, x] as const)]).values(),
  ];

  try {
    writeVault(
      log(
        {
          ...vault,
          items: merge(oldItems, newItems),
          collections: merge(oldLists, newLists),
        },
        {
          type: "IMPORTED",
          subject: kind === "json" ? "JSON file" : "CSV file",
          detail: `${newItems.length} items, ${newLists.length} setlists`,
        },
      ),
    );
  } catch {
    throw new Error("This browser’s storage is full or blocked. Your vault is unchanged.");
  }
  return { written: newItems.length + newLists.length };
}

export function exportLink(format: "json" | "csv"): ComponentProps<"a"> {
  return {
    href: "#",
    onClick(event) {
      // The link gets its address just before the browser follows it.
      const link = event.currentTarget;
      const { items, collections } = readVault();
      const text = (format === "json" ? toJson : toCsv)({ items, collections });
      const type = format === "json" ? "application/json" : "text/csv;charset=utf-8";
      const url = URL.createObjectURL(new Blob([text], { type }));
      link.href = url;
      link.download = `punchlinevault-${new Date().toISOString().slice(0, 10)}.${format}`;
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    },
  };
}
