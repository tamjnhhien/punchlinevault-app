"use client";

import { ThemeProvider, useTheme } from "next-themes";
import type { ReactNode } from "react";
import { Toaster } from "sonner";
import { CommandPalette } from "@/components/command-palette";
import { FocusOverlay } from "@/components/focus-overlay";
import { KeyboardShortcuts } from "@/components/keyboard-shortcuts";
import { QuickAdd } from "@/components/quick-add";

function Toasts() {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      position="bottom-right"
      mobileOffset={{ bottom: "calc(4.5rem + env(safe-area-inset-bottom))" }}
      toastOptions={{ style: { fontFamily: "var(--font-sans)" } }}
    />
  );
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      {children}
      <FocusOverlay />
      <CommandPalette />
      <QuickAdd />
      <KeyboardShortcuts />
      <Toasts />
    </ThemeProvider>
  );
}
