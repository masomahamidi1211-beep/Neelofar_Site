import type { MetadataRoute } from "next";
import { getAllArticles, getForms, getSpecialIssues } from "./lib/content-server";
import { absoluteSiteUrl, bilingualPaths, englishPath, languageAlternates } from "./lib/site-url";

export default function sitemap(): MetadataRoute.Sitemap {
  const articles = getAllArticles();
  const persianPaths = new Set([
    ...bilingualPaths, "/conversations", "/forms", "/magazine",
    "/multimedia", "/notes", "/podcast", "/recommendations", "/special",
    "/special/vizhe-nameh-avval",
    ...getFormsPaths(),
    ...getSpecialIssues().map(({ slug }) => `/special/${encodeURIComponent(slug)}`),
    ...articles.map(({ slug }) => `/notes/${encodeURIComponent(slug)}`),
    ...articles.flatMap(({ tags }) => tags.map((tag) => `/tag/${encodeURIComponent(tag)}`)),
  ]);

  return [
    ...Array.from(persianPaths, (path) => ({
      url: absoluteSiteUrl(path),
      alternates: { languages: languageAlternates(path) },
    })),
    ...bilingualPaths.map((path) => ({
      url: absoluteSiteUrl(englishPath(path)),
      alternates: { languages: languageAlternates(path) },
    })),
  ];
}

function getFormsPaths() {
  return Object.keys(getForms()).map((slug) => `/forms/${encodeURIComponent(slug)}`);
}
