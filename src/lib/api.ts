/** Browser calls to the route handlers. The static demo swaps this file for src/demo/api.ts. */
import type { ComponentProps } from "react";
import type { Filters, HumorItemDTO } from "./humor";
import type { ImportPreview, OnExisting } from "./import-plan";

async function getJson<T>(url: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(String(response.status));
  return response.json();
}

export function fetchItems(signal: AbortSignal): Promise<HumorItemDTO[]> {
  return getJson("/api/items", signal);
}

export function drawRandom(
  filters: Filters,
  seen: string[],
  signal: AbortSignal,
): Promise<{ item: HumorItemDTO | null; poolSize: number }> {
  const params = new URLSearchParams({ query: filters.query, seen: seen.join(",") });
  if (filters.status) params.set("status", filters.status);
  if (filters.format) params.set("format", filters.format);
  if (filters.style) params.set("style", filters.style);
  return getJson(`/api/shuffle?${params}`, signal);
}

async function postImport<T>(body: object): Promise<T> {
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
  if (!response.ok) {
    throw new Error(data.error ?? "The vault changed since the preview. Choose the file again.");
  }
  return data as T;
}

export function previewFile(kind: "json" | "csv", content: string): Promise<ImportPreview> {
  return postImport({ kind, content, mode: "preview" });
}

export function commitFile(
  kind: "json" | "csv",
  content: string,
  onExisting: OnExisting,
): Promise<{ written: number }> {
  return postImport({ kind, content, mode: "commit", onExisting });
}

export function exportLink(format: "json" | "csv"): ComponentProps<"a"> {
  return { href: `/api/export?format=${format}`, download: true };
}
