import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { siteIcons } from "@/app/lib/seo";
import { siteOrigin } from "@/app/lib/site-url";
import "../globals.css";

export const metadata: Metadata = { metadataBase: new URL(siteOrigin), icons: siteIcons };

export default function EnglishLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr" className="h-full antialiased">
      <body className="flex min-h-screen flex-col bg-[var(--page-bg)] text-[var(--ink)] [font-family:system-ui,sans-serif]">
        <header className="border-b border-[var(--line)] bg-[var(--header-bg)]">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-5">
            <Link href="/en" className="baru-focus flex items-center gap-3 text-xl font-bold">
              <Image src="/logo.png" alt="" width={40} height={40} />
              Neelofar
            </Link>
            <nav aria-label="Main navigation" className="flex flex-wrap gap-5 text-sm font-semibold">
              <Link href="/en/about" className="baru-focus hover:underline">About</Link>
              <Link href="/en/contact" className="baru-focus hover:underline">Contact</Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10 sm:py-16">{children}</main>
        <footer className="border-t border-[var(--line)] px-6 py-5 text-center text-sm text-[var(--muted)]">
          Neelofar · World Literature Program
        </footer>
      </body>
    </html>
  );
}
