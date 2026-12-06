import type { MetadataRoute } from "next";
import { getAllArticles, getSpecialIssues } from "./lib/content-server";
import { siteOrigin } from "./lib/site-url";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/", "/about", "/contact", "/conversations", "/forms", "/magazine",
    "/multimedia", "/notes", "/podcast", "/recommendations", "/special",
    "/special/vizhe-nameh-avval",
    ...getSpecialIssues().map(({ slug }) => `/special/${slug}`),
    ...getAllArticles().map(({ slug }) => `/notes/${slug}`),
  ];

  return paths.map((path) => ({ url: new URL(path, siteOrigin).href }));
}
