import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { marked } from "marked";
import { featuredImagePosition, featuredImageUrl } from "../../public/featured-image.mjs";
import { toPersianDigits } from "./date";

const contentDir = path.join(process.cwd(), "content");

export type Footnote = { id: string; text: string; title?: string; url?: string };

export type Article = {
  slug: string;
  title: string;
  author: string;
  section: string;
  show_on_home: boolean | null;
  featured: boolean | null;
  extra_sections: ArticleSection[];
  order: number;
  jalaliDate: string;
  footnotes: Footnote[];
  body: string;
  wordCount: number;
  readingTimeMinutes: number;
  image: string | null;
  imagePosition: string | null;
  imageAlt: string | null;
  tags: string[];
  subtitle: string[] | null;
  /** Optional PDF version of the piece (public path), linked under the text. */
  pdf: string | null;
};

export const articleSections = ["home", "notes", "special", "magazine", "conversations", "multimedia", "recommendations", "forms", "about"] as const;
export type ArticleSection = (typeof articleSections)[number];

function isArticleSection(value: unknown): value is ArticleSection {
  return articleSections.some((section) => section === value);
}

export type SpecialIssueSection = {
  key: string;
  title: string;
  description: string;
  articleSlugs: string[];
  image?: string | null;
  imagePosition?: string | null;
  imageAlt?: string | null;
  layout?: "grid" | "wide-row";
};

export type SpecialIssue = {
  slug: string;
  title: string;
  subtitle: string;
  credit: string;
  /** Short introduction shown on the ویژه‌نامه‌ها landing page. */
  summary?: string;
  /** The whole issue as a PDF, for download (public/docs). */
  pdf?: string;
  /** First page of the PDF, used as the issue's card image. */
  cover?: string;
  sections: SpecialIssueSection[];
};

export type SpecialIssueSectionResolved = Omit<SpecialIssueSection, "articleSlugs"> & {
  articles: Article[];
};

export type SpecialIssueResolved = Omit<SpecialIssue, "sections"> & {
  sections: SpecialIssueSectionResolved[];
};

/**
 * The Jalali date as "YYYY-MM-DD". The /admin editor saves it unquoted
 * (`jalaliDate: 1405-07-19`), which YAML reads as a calendar Date (UTC
 * midnight); String(date) would then show "Fri Jul 19 1405 ... GMT". Read the
 * numbers back from the Date instead -- the digits are the Jalali date as
 * typed, the calendar YAML assumed doesn't matter.
 */
function normalizeDate(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const p = (n: number, w = 2) => String(n).padStart(w, "0");
    return `${p(value.getUTCFullYear(), 4)}-${p(value.getUTCMonth() + 1)}-${p(value.getUTCDate())}`;
  }
  if (typeof value === "number") return String(value);
  return "";
}

function countWords(html: string): number {
  const plain = html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!plain) return 0;
  return plain.split(" ").length;
}

export function longExcerptOf(article: Pick<Article, "body">, minWords = 140, maxWords = 220): string {
  const cleanBody = article.body
    .replace(/<figure[\s\S]*?<\/figure>/g, "")
    .replace(/<div class="telegram-placeholder">[\s\S]*?<\/div>/g, "");
  const paragraphs = [...cleanBody.matchAll(/<p>([\s\S]*?)<\/p>/g)]
    .map((m) => m[1].replace(/<[^>]+>/g, "").replace(/\\-/g, "-").trim())
    .filter(Boolean);

  let text = "";
  let words: string[] = [];
  for (const p of paragraphs) {
    text = text ? `${text} ${p}` : p;
    words = text.split(/\s+/).filter(Boolean);
    if (words.length >= minWords) break;
  }

  if (words.length <= maxWords) return text;

  const capped = words.slice(0, maxWords).join(" ");
  const sentenceEnd = Math.max(
    capped.lastIndexOf("."),
    capped.lastIndexOf("؟"),
    capped.lastIndexOf("!"),
    capped.lastIndexOf("۔")
  );
  if (sentenceEnd > capped.length * 0.4) {
    return capped.slice(0, sentenceEnd + 1);
  }
  return capped.trim() + "…";
}

export function inlineFootnotes(bodyHtml: string, footnotes: Footnote[]): string {
  if (footnotes.length === 0) return bodyHtml;

  const footnoteById = new Map(footnotes.map((fn) => [fn.id, fn]));

  return bodyHtml.replace(
    /<sup class="fn-ref"><a id="fnref-(\d+)" href="#fn-(\d+)">([\s\S]*?)<\/a><\/sup>/g,
    (marker, id: string) =>
      footnoteById.has(id)
        ? `<span class="inline-footnote-placeholder" data-footnote-id="${id}" data-footnote-number="${toPersianDigits(id)}"></span>`
        : marker
  );
}

function articleFromFile(slug: string, fullPath: string): Article {
  const fileContents = fs.readFileSync(fullPath, "utf8");
  const { data, content } = matter(fileContents);
  const body = marked.parse(content, { breaks: true }) as string;
  const wordCount = countWords(body);

  const titleStr = typeof data.title === "string" ? data.title : "";
  const resolvedImage = featuredImageUrl(data.image);

  const rawTags = Array.isArray(data.tags) ? data.tags : [];
  const defaultTags = rawTags.length > 0 
    ? rawTags 
    : [data.section && data.section !== "notes" ? String(data.section) : "یادداشت", "مادران و دختران"];

  return {
    slug,
    title: titleStr,
    author: data.author ?? "",
    section: data.section ?? "",
    show_on_home: typeof data.show_on_home === "boolean" ? data.show_on_home : null,
    featured: typeof data.featured === "boolean" ? data.featured : null,
    extra_sections: Array.isArray(data.extra_sections) ? data.extra_sections.filter(isArticleSection) : [],
    order: typeof data.order === "number" ? data.order : 0,
    jalaliDate: normalizeDate(data.jalaliDate),
    footnotes: Array.isArray(data.footnotes)
      ? data.footnotes.map((footnote) => ({
          id: String(footnote.id),
          text: String(footnote.text ?? ""),
          ...(typeof footnote.title === "string" ? { title: footnote.title } : {}),
          ...(typeof footnote.url === "string" ? { url: footnote.url } : {}),
        }))
      : [],
    body,
    wordCount,
    readingTimeMinutes: Math.max(1, Math.round(wordCount / 200)),
    image: resolvedImage,
    imagePosition: featuredImagePosition(data.imagePosition),
    imageAlt: typeof data.imageAlt === "string" ? data.imageAlt : null,
    subtitle: Array.isArray(data.subtitle) ? data.subtitle : null,
    tags: defaultTags,
    pdf: typeof data.pdf === "string" && data.pdf ? data.pdf : null,
  };
}

export function getAllArticles(): Article[] {
  const directory = path.join(contentDir, "articles");
  const files = fs.readdirSync(directory).filter((file) => file.endsWith(".md"));

  return files
    .map((file) => articleFromFile(file.replace(/\.md$/, ""), path.join(directory, file)))
    .sort((a, b) => a.order - b.order);
}

/** Explicit navigation placements take priority over the historical note and interview lists. */
export function getArticlesBySection(section: Exclude<ArticleSection, "home">): Article[] {
  const hidden = section === "notes" ? new Set(getHomepage().notesPage?.hidden ?? []) : new Set<string>();
  return getAllArticles().filter((article) => {
    if (article.section === section || article.extra_sections.includes(section)) return true;
    if (isArticleSection(article.section)) return false;
    if (section === "notes") return !hidden.has(article.slug);
    if (section === "conversations") return article.tags.includes("گفتگو") || article.section === "goftogoo";
    return false;
  });
}

export function getHomepageArticles(home: HomepageConfig, articles: Article[]): Article[] {
  const curated = new Set([
    home.hero?.article, ...(home.notes?.articles ?? []), home.featured?.article,
    ...(home.translations?.articles ?? []), home.story?.article,
  ]);
  return articles.filter((article) => article.show_on_home ?? (article.section === "home" || curated.has(article.slug)));
}

export function getArticleBySlug(slug: string): Article | null {
  const fullPath = path.join(contentDir, "articles", `${slug}.md`);
  if (!fs.existsSync(fullPath)) return null;
  return articleFromFile(slug, fullPath);
}

export function getBooks() {
  const file = fs.readFileSync(path.join(contentDir, "books.json"), "utf8");
  return JSON.parse(file);
}

export type BookRecommendation = {
  title: string;
  author: string;
  translator: string;
  country: string;
  genre: string;
  note: string;
  section: string;
  editorialNote: string;
};

export function getBookRecommendations(): BookRecommendation[] {
  const file = fs.readFileSync(path.join(process.cwd(), "data", "book-recommendations.json"), "utf8");
  return JSON.parse(file);
}

export function getArticlesByTag(tag: string): Article[] {
  return getAllArticles().filter((article) => article.tags.includes(tag));
}

export function getOtherArticlesByAuthor(author: string, excludeSlug: string): Article[] {
  return getAllArticles().filter((article) => article.author === author && article.slug !== excludeSlug);
}

export function getSpecialIssueContainingArticle(slug: string): SpecialIssue | null {
  return (
    getSpecialIssues().find((issue) =>
      issue.sections.some((section) => section.articleSlugs.includes(slug))
    ) ?? null
  );
}

export function getOtherArticlesInSameIssue(slug: string, limit = 5): Article[] {
  const issue = getSpecialIssueContainingArticle(slug);
  if (!issue) return [];

  const otherSlugs = issue.sections
    .flatMap((section) => section.articleSlugs)
    .filter((s) => s !== slug);

  const articlesBySlug = new Map(getAllArticles().map((article) => [article.slug, article]));
  return otherSlugs
    .map((s) => articlesBySlug.get(s))
    .filter((article): article is Article => Boolean(article))
    .slice(0, limit);
}

export type PodcastEpisode = { title: string; description: string; url: string; date: string };
export type MultimediaItem = { title: string; description: string; url: string; date: string };

export function getPodcastEpisodes(): PodcastEpisode[] {
  const file = fs.readFileSync(path.join(contentDir, "podcast.json"), "utf8");
  return JSON.parse(file);
}

export function getMultimediaItems(): MultimediaItem[] {
  const file = fs.readFileSync(path.join(contentDir, "multimedia.json"), "utf8");
  return JSON.parse(file);
}

export function getForms() {
  const file = fs.readFileSync(path.join(contentDir, "forms.json"), "utf8");
  return JSON.parse(file);
}

export function getSpecialIssues(): SpecialIssue[] {
  const file = fs.readFileSync(path.join(contentDir, "special-issues.json"), "utf8");
  return JSON.parse(file);
}

export function getSpecialIssue(slug: string): SpecialIssueResolved | null {
  const issue = getSpecialIssues().find((item) => item.slug === slug);
  if (!issue) return null;

  const articlesBySlug = new Map(getAllArticles().map((article) => [article.slug, article]));

  return {
    ...issue,
    sections: issue.sections.map((section) => ({
      key: section.key,
      title: section.title,
      description: section.description,
      image: section.image ?? null,
      imagePosition: section.imagePosition ?? null,
      imageAlt: section.imageAlt ?? null,
      layout: section.layout,
      articles: section.articleSlugs
        .map((slug) => articlesBySlug.get(slug))
        .filter((article): article is Article => Boolean(article)),
    })),
  };
}
/** Homepage sections: which articles appear where, and the section headings.
 * Edited through the CMS at /admin (content/homepage.json). */
export type HomepageConfig = {
  hero: { badge: string; label: string; article: string };
  notes: { heading: string; articles: string[] };
  featured: { heading: string; article: string };
  translations: { heading: string; articles: string[] };
  story: { heading: string; article: string };
  /** Pinned list in every article page's sidebar (in this order). */
  sidebar?: { heading: string; articles: string[] };
  /** Articles left out of the یادداشت‌ها listing page (/notes). They stay
   * published and reachable from their special issue and by link. */
  notesPage?: { hidden: string[] };
};

export function getHomepage(): HomepageConfig {
  const file = fs.readFileSync(path.join(contentDir, "homepage.json"), "utf8");
  return JSON.parse(file) as HomepageConfig;
}

/** One piece of the first special issue. Its full text is a regular
 * article, content/articles/{slug}.md (read at /notes/{slug}). */
export type FirstIssuePiece = {
  n: number;
  slug: string;
  title: string;
  subtitle: string;
  author: string;
  image: string;
  imagePosition: string;
  /** Card excerpt (the piece's opening lines). */
  excerpt: string;
};

export type FirstIssue = {
  title: string;
  subtitle: string;
  summary: string;
  /** The whole magazine issue as a PDF, for download (public/docs). */
  pdf?: string;
  /** First page of the PDF, used as the issue's card image. */
  cover?: string;
  pieces: FirstIssuePiece[];
};

/** The first special issue («کتاب‌نامه‌ی دختران»): its table of contents, in
 * content/vizhe-nameh-avval.json (titles and bylines as printed in the
 * magazine). Text extracted from the issue's PDF into article files. */
export function getVizheNamehAvval(): FirstIssue {
  const file = fs.readFileSync(path.join(contentDir, "vizhe-nameh-avval.json"), "utf8");
  return JSON.parse(file) as FirstIssue;
}
