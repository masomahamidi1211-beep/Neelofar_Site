import type { MetadataRoute } from "next";
import { getAllArticles, getForms, getSpecialIssues } from "./lib/content-server";
import { absoluteSiteUrl } from "./lib/site-url";

export default function sitemap(): MetadataRoute.Sitemap {
  const articles = getAllArticles();
  const paths = new Set([
    "/", "/about", "/contact", "/conversations", "/forms", "/magazine",
    "/multimedia", "/notes", "/podcast", "/recommendations", "/special",
    "/special/vizhe-nameh-avval",
    ...getFormsPaths(),
    ...getSpecialIssues().map(({ slug }) => `/special/${encodeURIComponent(slug)}`),
    ...articles.map(({ slug }) => `/notes/${encodeURIComponent(slug)}`),
    ...articles.flatMap(({ tags }) => tags.map((tag) => `/tag/${encodeURIComponent(tag)}`)),
  ]);

  return Array.from(paths, (path) => ({ url: absoluteSiteUrl(path) }));
}

function getFormsPaths() {
  return Object.keys(getForms()).map((slug) => `/forms/${encodeURIComponent(slug)}`);
}
