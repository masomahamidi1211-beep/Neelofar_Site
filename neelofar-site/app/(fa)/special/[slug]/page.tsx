import { notFound } from "next/navigation";
import { getSpecialIssue, getSpecialIssues, longExcerptOf } from "@/app/lib/content-server";
import { PatternCardGrid } from "@/app/components/home-card-grid";
import { BackToIssues, DownloadPdfButton } from "@/app/components/issue-overview-card";
import { SectionIntro } from "@/app/components/section-intro";
import { WideRow } from "@/app/components/wide-row";
import StaggerGrid from "@/app/components/stagger-grid";
import { pageMetadata } from "@/app/lib/seo";

export async function generateStaticParams() {
  return getSpecialIssues().map((issue) => ({ slug: issue.slug }));
}

async function getIssue(params: Promise<{ slug: string }>) {
  const { slug: rawSlug } = await params;
  // Turbopack's dev router hands this segment still percent-encoded for
  // non-ASCII (Persian) slugs instead of decoding it -- decode defensively.
  const slug = rawSlug.includes("%") ? decodeURIComponent(rawSlug) : rawSlug;
  const issue = getSpecialIssue(slug);

  if (!issue) {
    notFound();
  }
  return issue;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const issue = await getIssue(params);
  return pageMetadata({
    path: `/special/${encodeURIComponent(issue.slug)}`,
    title: issue.title,
    description: issue.summary ? `از ویژه‌نامه‌های نیلوفر — ${issue.summary}` : `ویژه‌نامهٔ «${issue.title}» را در نیلوفر بخوانید.`,
    image: issue.cover,
  });
}

export default async function SpecialIssuePage({ params }: { params: Promise<{ slug: string }> }) {
  const issue = await getIssue(params);

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <BackToIssues />
      <p className="mt-6 text-sm text-[#6b6b6b]">{issue.credit}</p>
      <h1 className="mt-2 text-4xl font-bold leading-[1.5] sm:text-5xl">{issue.title}</h1>
      <p className="mt-3 text-xl text-[#4a4a4a]">{issue.subtitle}</p>
      {issue.pdf && (
        <DownloadPdfButton href={issue.pdf} title={issue.title.split(":")[0].trim()} className="mt-5" />
      )}

      <div className="mt-8">
        {issue.sections.map((section, index) => {
          const isWideRow = section.layout === "wide-row";
          // No top margin when directly following a wide-row section, so its
          // shared #f0f0f0/hairline treatment reads as one continuous block
          // with zero gap into the next section, instead of a floating row.
          const previousWasWideRow = index > 0 && issue.sections[index - 1].layout === "wide-row";
          const topMargin = index === 0 ? "" : previousWasWideRow ? "" : "mt-10";

          return (
            <section key={section.key} id={section.key} className={`scroll-mt-24 ${topMargin}`}>
              {!isWideRow && <h2 className="section-heading text-3xl font-bold">{section.title}</h2>}
              {section.image && section.description && (
                <div className="mt-2">
                  <SectionIntro
                    image={section.image}
                    imagePosition={section.imagePosition}
                    imageAlt={section.imageAlt}
                    text={section.description}
                  />
                </div>
              )}
              {section.articles.length > 0 && isWideRow && (
                <StaggerGrid className="divide-y divide-[#d4d4d4] bg-[#f0f0f0]">
                  {section.articles.map((article) => (
                    <WideRow
                      key={article.slug}
                      article={{
                        slug: article.slug,
                        title: article.title,
                        author: article.author,
                        excerpt: longExcerptOf(article, 140, 260),
                        date: "",
                        image: article.image,
                        imagePosition: article.imagePosition,
                        imageAlt: article.imageAlt,
                      }}
                    />
                  ))}
                </StaggerGrid>
              )}
              {section.articles.length > 0 && !isWideRow && (
                // Homepage-style cards (same as the یادداشت‌ها page).
                <PatternCardGrid articles={section.articles} className="mt-5" />
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
