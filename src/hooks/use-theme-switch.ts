"use client";

import { useTheme } from "next-themes";
import { useCallback } from "react";
import { flushSync } from "react-dom";

/** Cross-fades between themes where the browser supports view transitions. */
export function useThemeSwitch() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const change = useCallback(
    (next: string) => {
      if (!document.startViewTransition) return setTheme(next);
      document.startViewTransition(() => flushSync(() => setTheme(next)));
    },
    [setTheme],
  );
  const toggle = useCallback(
    () => change(resolvedTheme === "dark" ? "light" : "dark"),
    [change, resolvedTheme],
  );
  return { theme, change, toggle };
}
