import { pageMetadata } from "@/app/lib/seo";
import { getArticlesBySection } from "@/app/lib/content-server";
import { PatternCardGrid } from "@/app/components/home-card-grid";
export const metadata = pageMetadata({
  path: "/magazine",
  title: "مجله نیلوفر",
  description: "مجلهٔ نیلوفر، رسانهٔ نشراتی برنامهٔ ادبیات جهان، آثار ادبی نویسندگان افغانستان را منتشر می‌کند.",
});

export default function MagazinePage() {
  const articles = getArticlesBySection("magazine");
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      {articles.length ? (
        <>
          <h1 className="text-4xl font-bold">مجله نیلوفر</h1>
          <PatternCardGrid articles={articles} className="mt-8" />
        </>
      ) : (
        <div className="border border-dashed border-[var(--hairline)] py-16 text-center text-[#6b6b6b]">
          <h1 className="text-xl font-semibold text-[#111111]">مجله نیلوفر</h1>
          <p className="mt-2 text-base">این بخش به‌زودی راه‌اندازی می‌شود.</p>
        </div>
      )}
    </div>
  );
}
