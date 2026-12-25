"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";
import { useThemeSwitch } from "@/hooks/use-theme-switch";
import { useUI } from "@/stores/ui";

const ROUTES: Record<string, string> = { v: "/vault", s: "/setlists", d: "/" };
const SEQUENCE_MS = 1200;

function isTyping(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      Boolean(
        target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])'),
      ))
  );
}

export function KeyboardShortcuts() {
  const router = useRouter();
  const { toggle: toggleTheme } = useThemeSwitch();
  const open = useUI((s) => s.shortcutsOpen);
  const setOpen = useUI((s) => s.setShortcuts);
  const leader = useRef(0);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing) return;
      const ui = useUI.getState();
      const key = event.key.toLowerCase();

      if ((event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && key === "k") {
        // The palette's own input has focus while it is open, and must still be closable.
        if (isTyping(event.target) && !ui.paletteOpen) return;
        event.preventDefault();
        if (ui.paletteOpen || !document.querySelector('[role$="dialog"][data-state="open"]') || ui.focus) {
          ui.setPalette(!ui.paletteOpen);
        }
        return;
      }

      if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
      if (isTyping(event.target)) return;
      if (event.shiftKey && key === "d") {
        event.preventDefault();
        toggleTheme();
        return;
      }
      // Dialogs and menus own the keyboard while they are open.
      if (document.querySelector('[role$="dialog"][data-state="open"], [role="menu"][data-state="open"]')) return;

      const followsG = Date.now() - leader.current < SEQUENCE_MS;
      leader.current = 0;
      if (event.key === "?") {
        event.preventDefault();
        ui.setShortcuts(true);
      } else if (event.shiftKey) {
        return;
      } else if (followsG && ROUTES[key]) {
        event.preventDefault();
        router.push(ROUTES[key]);
      } else if (key === "g") {
        leader.current = Date.now();
      } else if (key === "n") {
        event.preventDefault(); // Keeps the letter out of the field that is about to focus.
        ui.openQuickAdd();
      } else if (key === "r") {
        event.preventDefault();
        ui.openShuffle();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router, toggleTheme]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent title="Keyboard shortcuts" className="md:max-w-md">
        <div className="overflow-y-auto px-5 pt-3 pb-5">
          <ShortcutList />
        </div>
      </DialogContent>
    </Dialog>
  );
}

const SHORTCUTS: [keys: string[], label: string][] = [
  [["⌘/Ctrl", "K"], "Search and commands"],
  [["N"], "Add a joke, bit or special"],
  [["R"], "Shuffle"],
  [["Space"], "Reveal or hide the punchline while focused"],
  [["←", "→"], "Move through a rehearsal"],
  [["G", "D"], "Go to Dashboard"],
  [["G", "V"], "Go to Vault"],
  [["G", "S"], "Go to Setlists"],
  [["⌘/Ctrl", "S"], "Save in the studio"],
  [["Shift", "D"], "Switch light and dark"],
  [["?"], "Show this list"],
];

export function ShortcutList() {
  return (
    <dl className="divide-y divide-border">
      {SHORTCUTS.map(([keys, label]) => (
        <div key={label} className="flex min-h-10 items-center justify-between gap-4 text-sm">
          <dt>{label}</dt>
          <dd className="flex shrink-0 gap-1">
            {keys.map((k) => (
              <Kbd key={k}>{k}</Kbd>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}
