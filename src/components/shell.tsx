"use client";

import {
  ChartColumn,
  Library,
  ListMusic,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  Shuffle,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { cn } from "@/lib/utils";
import { useUI } from "@/stores/ui";

const SIDEBAR_COOKIE = "sidebar";

const NAV = [
  { href: "/", label: "Dashboard", icon: ChartColumn },
  { href: "/vault", label: "Vault", icon: Library },
  { href: "/setlists", label: "Setlists", icon: ListMusic },
] as const;

function useIsActive() {
  const pathname = usePathname();
  return (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
}

function Mark() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden className="size-5 shrink-0">
      <rect x="1" y="2" width="18" height="4" rx="1" fill="currentColor" />
      <rect x="1" y="8" width="11" height="4" rx="1" fill="currentColor" />
      <rect x="1" y="14" width="15" height="4" rx="1" fill="var(--cover)" />
    </svg>
  );
}

export function Shell({
  defaultCollapsed,
  children,
}: {
  defaultCollapsed: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-primary px-4 py-3 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <Sidebar defaultCollapsed={defaultCollapsed} />
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileHeader />
        <main
          id="main"
          tabIndex={-1}
          className="mx-auto w-full max-w-5xl flex-1 px-4 pt-3 pb-[calc(6rem+env(safe-area-inset-bottom))] outline-none md:px-8 md:pt-8 md:pb-16"
        >
          {children}
        </main>
        <BottomNav />
      </div>
    </div>
  );
}

function Sidebar({ defaultCollapsed }: { defaultCollapsed: boolean }) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const isActive = useIsActive();
  const setPalette = useUI((s) => s.setPalette);
  const openQuickAdd = useUI((s) => s.openQuickAdd);
  const openShuffle = useUI((s) => s.openShuffle);

  function toggle() {
    const next = !collapsed;
    setCollapsed(next);
    // A cookie, so the server renders the right width and nothing jumps on load.
    document.cookie = `${SIDEBAR_COOKIE}=${next ? "collapsed" : "open"}; path=/; max-age=31536000; samesite=lax`;
  }

  const row = cn(
    "flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-sm text-muted hover:bg-hover hover:text-foreground [&_svg]:size-4 [&_svg]:shrink-0",
    collapsed && "justify-center px-0",
  );
  const action = (label: string, icon: ReactNode, key: ReactNode, onClick: () => void) => (
    <button type="button" onClick={onClick} className={row} title={collapsed ? label : undefined} aria-label={label}>
      {icon}
      {collapsed ? null : (
        <>
          <span className="flex-1 text-left">{label}</span>
          {key}
        </>
      )}
    </button>
  );

  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-border bg-surface p-2.5 transition-[width] duration-200 md:flex",
        collapsed ? "w-15" : "w-60",
      )}
    >
      <div className={cn("mb-4 flex items-center", collapsed ? "flex-col gap-2" : "justify-between")}>
        <Link
          href="/"
          aria-label="PunchlineVault, dashboard"
          className="flex h-9 items-center gap-2.5 rounded-md px-2 font-voice font-semibold"
        >
          <Mark />
          {collapsed ? null : "PunchlineVault"}
        </Link>
        <button
          type="button"
          onClick={toggle}
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="flex size-9 items-center justify-center rounded-md text-muted hover:bg-hover hover:text-foreground [&_svg]:size-4"
        >
          {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
        </button>
      </div>

      <div className="space-y-0.5">
        {action(
          "Search",
          <Search />,
          <span className="flex gap-1">
            <Kbd>⌘/Ctrl</Kbd>
            <Kbd>K</Kbd>
          </span>,
          () => setPalette(true),
        )}
        {action("Add", <Plus />, <Kbd>N</Kbd>, () => openQuickAdd())}
        {action("Shuffle", <Shuffle />, <Kbd>R</Kbd>, openShuffle)}
      </div>

      <nav aria-label="Main" className="mt-4 space-y-0.5 border-t border-border pt-4">
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={isActive(href) ? "page" : undefined}
            aria-label={label}
            title={collapsed ? label : undefined}
            className={cn(row, isActive(href) && "bg-hover font-medium text-foreground")}
          >
            <Icon />
            {collapsed ? null : label}
          </Link>
        ))}
      </nav>
      <Link
        href="/settings"
        aria-current={isActive("/settings") ? "page" : undefined}
        aria-label="Settings"
        title={collapsed ? "Settings" : undefined}
        className={cn(row, "mt-auto", isActive("/settings") && "bg-hover font-medium text-foreground")}
      >
        <Settings />
        {collapsed ? null : "Settings"}
      </Link>
    </aside>
  );
}

function MobileHeader() {
  const setPalette = useUI((s) => s.setPalette);
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background pt-[env(safe-area-inset-top)] md:hidden">
      <div className="flex h-13 items-center justify-between pr-1.5 pl-4">
        <Link href="/" className="flex h-11 items-center gap-2.5 font-voice font-semibold">
          <Mark />
          PunchlineVault
        </Link>
        <div className="flex">
          <Button variant="ghost" size="icon" aria-label="Search" onClick={() => setPalette(true)}>
            <Search className="size-5!" />
          </Button>
          <Button variant="ghost" size="icon" asChild>
            <Link href="/settings" aria-label="Settings">
              <Settings className="size-5!" />
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
}

function BottomNav() {
  const isActive = useIsActive();
  const openQuickAdd = useUI((s) => s.openQuickAdd);
  const openShuffle = useUI((s) => s.openShuffle);
  const cell =
    "flex h-14 flex-1 flex-col items-center justify-center gap-1 text-xs text-muted [&_svg]:size-5";
  const link = ({ href, label, icon: Icon }: (typeof NAV)[number]) => (
    <Link
      key={href}
      href={href}
      aria-current={isActive(href) ? "page" : undefined}
      className={cn(cell, isActive(href) && "font-semibold text-foreground")}
    >
      <Icon aria-hidden />
      {label}
    </Link>
  );
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {link(NAV[0])}
      {link(NAV[1])}
      <button type="button" onClick={() => openQuickAdd()} className={cell}>
        <span className="flex h-8 w-12 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Plus aria-hidden />
        </span>
        <span className="sr-only">Add</span>
      </button>
      {link(NAV[2])}
      <button type="button" onClick={openShuffle} className={cell}>
        <Shuffle aria-hidden />
        Shuffle
      </button>
    </nav>
  );
}
