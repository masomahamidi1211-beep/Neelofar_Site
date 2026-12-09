import type { Metadata } from "next";
import { absoluteSiteUrl } from "./site-url";

const siteName = "نیلوفر";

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
  image,
  type = "website",
}: {
  path: string;
  title: string;
  description: string;
  image?: string | null;
  type?: "website" | "article";
}): Metadata {
  const brandedTitle = title.includes(siteName) ? title : `${title} | ${siteName}`;
  const canonical = absoluteSiteUrl(path);
  const images = image ? [{ url: image }] : [{ url: "/og-image.png", width: 1200, height: 630 }];

  return {
    title: brandedTitle,
    description,
    alternates: { canonical },
    openGraph: {
      type,
      title: brandedTitle,
      description,
      url: canonical,
      siteName,
      locale: "fa_AF",
      images,
    },
    twitter: { card: "summary_large_image", title: brandedTitle, description, images },
  };
}
