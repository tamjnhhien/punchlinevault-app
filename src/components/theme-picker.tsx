"use client";

import { Moon, Sun, SunMoon } from "lucide-react";
import { useSyncExternalStore } from "react";
import { useThemeSwitch } from "@/hooks/use-theme-switch";
import { cn } from "@/lib/utils";

const OPTIONS = [
  { value: "system", label: "System", icon: SunMoon },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
] as const;

const never = () => () => {};

export function ThemePicker() {
  const { theme, change } = useThemeSwitch();
  // The server cannot know the stored choice, so nothing is marked until hydration.
  const mounted = useSyncExternalStore(never, () => true, () => false);
  return (
    <div role="group" aria-label="Theme" className="inline-flex rounded-lg border border-border bg-surface p-1">
      {OPTIONS.map(({ value, label, icon: Icon }) => {
        const selected = mounted && theme === value;
        return (
          <button
            key={value}
            type="button"
            aria-pressed={selected}
            onClick={() => change(value)}
            className={cn(
              "flex h-11 items-center gap-2 rounded-md px-3.5 text-sm md:h-8",
              selected ? "bg-raised font-medium shadow-sm" : "text-muted hover:text-foreground",
            )}
          >
            <Icon aria-hidden className="size-4" />
            {label}
          </button>
        );
      })}
    </div>
  );
}
