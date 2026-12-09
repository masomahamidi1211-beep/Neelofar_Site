import type { Metadata } from "next";
import { absoluteSiteUrl, languageAlternates } from "./site-url";

const names = { fa: "نیلوفر", en: "Neelofar" };
const locales = { fa: "fa_AF", en: "en_US" };

export const siteIcons: Metadata["icons"] = {
  icon: [
    { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
    { url: "/icon-512.png", type: "image/png", sizes: "512x512" },
  ],
  apple: "/apple-icon.png",
};

export function pageMetadata({
  path,
  title,
  description,
  language = "fa",
  persianPath = path,
  image,
  type = "website",
}: {
  path: string;
  title: string;
  description: string;
  language?: "fa" | "en";
  persianPath?: string;
  image?: string | null;
  type?: "website" | "article";
}): Metadata {
  const name = names[language];
  const brandedTitle = title.includes(name) ? title : `${title} | ${name}`;
  const canonical = absoluteSiteUrl(path);
  const languages = languageAlternates(persianPath);
  const images = image ? [{ url: image }] : [{ url: "/og-image.png", width: 1200, height: 630 }];

  return {
    title: brandedTitle,
    description,
    alternates: { canonical, languages },
    openGraph: {
      type,
      title: brandedTitle,
      description,
      url: canonical,
      siteName: name,
      locale: locales[language],
      alternateLocale: languages ? [locales[language === "fa" ? "en" : "fa"]] : undefined,
      images,
    },
    twitter: { card: "summary_large_image", title: brandedTitle, description, images },
  };
}
