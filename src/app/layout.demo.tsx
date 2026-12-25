import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/hanken-grotesk";
import type { Metadata } from "next";
import { Providers } from "@/components/providers";
import { Shell } from "@/components/shell";
import "./globals.css";
import { metadata as base, viewport } from "./layout";

const root = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export { viewport };
// Next.js adds the base path to links and scripts, but not to these.
export const metadata: Metadata = {
  ...base,
  manifest: `${root}/manifest.json`,
  icons: { icon: `${root}/icons/icon.svg`, apple: `${root}/icons/apple-touch-icon.png` },
};

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">
        <Providers>
          <Shell defaultCollapsed={false}>
            <p className="mb-4 text-sm text-muted">
              Demo: your changes are saved in this browser only.{" "}
              <a
                href="https://github.com/tamjnhhien/punchlinevault-app"
                className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-foreground md:min-h-0"
              >
                Get the full app
              </a>
            </p>
            {children}
          </Shell>
        </Providers>
      </body>
    </html>
  );
}
