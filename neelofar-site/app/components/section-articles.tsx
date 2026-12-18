import { getArticlesBySection, type ArticleSection } from "../lib/content-server";
import { PatternCardGrid } from "./home-card-grid";

export function SectionArticles({ section }: {
  section: Exclude<ArticleSection, "home">;
}) {
  const articles = getArticlesBySection(section);
  if (!articles.length) return null;

  return (
    <section className="mt-10">
      <h2 className="mb-6 border-b border-[var(--hairline)] pb-3 text-2xl font-bold">نوشته‌ها</h2>
      <PatternCardGrid articles={articles} />
    </section>
  );
}
