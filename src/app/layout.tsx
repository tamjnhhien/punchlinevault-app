import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/hanken-grotesk";
import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { Providers } from "@/components/providers";
import { Shell } from "@/components/shell";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "PunchlineVault", template: "%s | PunchlineVault" },
  description: "Write, rehearse and rate your jokes, bits and comedy specials.",
  manifest: "/manifest.json",
  icons: { icon: "/icons/icon.svg", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Punchline", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#1a1d27" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const collapsed = (await cookies()).get("sidebar")?.value === "collapsed";
  return (
    // next-themes sets the class before hydration, hence the suppressed warning.
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">
        <Providers>
          <Shell defaultCollapsed={collapsed}>{children}</Shell>
        </Providers>
      </body>
    </html>
  );
}
