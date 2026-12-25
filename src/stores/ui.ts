import { create } from "zustand";
import { NO_FILTERS, type Filters, type HumorItemDTO, type Sort } from "@/lib/humor";

type FocusState =
  | { mode: "shuffle" }
  | { mode: "queue"; title: string; items: HumorItemDTO[]; start: number };

type UIState = {
  paletteOpen: boolean;
  shortcutsOpen: boolean;
  quickAdd: { setup: string } | null;
  focus: FocusState | null;
  filters: Filters;
  sort: Sort;
  setPalette: (open: boolean) => void;
  setShortcuts: (open: boolean) => void;
  openQuickAdd: (setup?: string) => void;
  closeQuickAdd: () => void;
  openShuffle: () => void;
  openQueue: (title: string, items: HumorItemDTO[], start?: number) => void;
  closeFocus: () => void;
  setFilters: (patch: Partial<Filters>) => void;
  replaceFilters: (filters: Partial<Filters>) => void;
  setSort: (sort: Sort) => void;
};

/** Transient interface state. Records themselves always come from the server. */
export const useUI = create<UIState>((set) => ({
  paletteOpen: false,
  shortcutsOpen: false,
  quickAdd: null,
  focus: null,
  filters: NO_FILTERS,
  sort: "newest",
  setPalette: (paletteOpen) => set({ paletteOpen }),
  setShortcuts: (shortcutsOpen) => set({ shortcutsOpen }),
  openQuickAdd: (setup = "") => set({ quickAdd: { setup }, paletteOpen: false }),
  closeQuickAdd: () => set({ quickAdd: null }),
  openShuffle: () => set({ focus: { mode: "shuffle" }, paletteOpen: false }),
  openQueue: (title, items, start = 0) =>
    set({ focus: { mode: "queue", title, items, start }, paletteOpen: false }),
  closeFocus: () => set({ focus: null }),
  setFilters: (patch) => set((s) => ({ filters: { ...s.filters, ...patch } })),
  replaceFilters: (filters) => set({ filters: { ...NO_FILTERS, ...filters } }),
  setSort: (sort) => set({ sort }),
}));

export function hasFilters(f: Filters) {
  return Boolean(f.query.trim() || f.status || f.format || f.style);
}
