import type { HumorItemDTO } from "@/lib/humor";

export function makeItem(over: Partial<HumorItemDTO> = {}): HumorItemDTO {
  return {
    id: "a",
    format: "ONE_LINER",
    status: "TESTING",
    title: "",
    setup: "Setup",
    punchline: "",
    callbacks: "",
    author: "",
    source: "",
    year: null,
    laughScore: null,
    laughs: 0,
    durationSec: null,
    styles: [],
    tags: [],
    notes: "",
    createdAt: "2026-01-02T03:04:05.000Z",
    updatedAt: "2026-01-02T03:04:05.000Z",
    ...over,
  };
}
