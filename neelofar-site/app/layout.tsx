import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import SiteShell from "./components/site-shell";
import { siteOrigin } from "./lib/site-url";

const vazirmatn = localFont({
  src: [
    { path: "../public/fonts/Vazirmatn-Regular.woff2", weight: "400", style: "normal" },
    { path: "../public/fonts/Vazirmatn-Medium.woff2", weight: "500", style: "normal" },
    { path: "../public/fonts/Vazirmatn-Bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-vazirmatn",
  display: "swap",
  // Only a fallback behind IR Lotus: don't let its three files compete with
  // the hero image at the start of the page load.
  preload: false,
});

// Article title/author/body only (see .article-title/.article-author/
// .article-body in globals.css) -- nav, footer, and other page headings
// stay on Vazirmatn. Sourced from baru.ir's own self-hosted @font-face
// (IRLotus/IRLotusBold) -- only Regular and Bold exist, no Medium, so
// the author line reuses Regular.
const irLotus = localFont({
  src: [
    { path: "../public/fonts/IRLotus-Regular.woff", weight: "400", style: "normal" },
    { path: "../public/fonts/IRLotus-Bold.woff", weight: "700", style: "normal" },
  ],
  variable: "--font-ir-lotus",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: { default: "نیلوفر", template: "%s | نیلوفر" },
  description: "وب‌سایت نیلوفر برای گسترش کتاب‌خوانی و رمان‌خوانی در میان نوجوانان و جوانان افغانستان",
  icons: {
    icon: [
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
      { url: "/icon-512.png", type: "image/png", sizes: "512x512" },
    ],
    apple: "/apple-icon.png",
  },
  openGraph: {
    title: "نیلوفر",
    description: "وب‌سایت نیلوفر برای گسترش کتاب‌خوانی و رمان‌خوانی در میان نوجوانان و جوانان افغانستان",
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "نیلوفر",
    description: "وب‌سایت نیلوفر برای گسترش کتاب‌خوانی و رمان‌خوانی در میان نوجوانان و جوانان افغانستان",
    images: ["/og-image.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fa"
      dir="rtl"
      className={`${vazirmatn.variable} ${irLotus.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-white text-[#111111]">
        <SiteShell>{children}</SiteShell>
      </body>
    </html>
  );
}
