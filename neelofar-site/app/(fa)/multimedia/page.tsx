import { pageMetadata } from "@/app/lib/seo";
import { getArticlesBySection, getMultimediaItems } from "@/app/lib/content-server";
import { PatternCardGrid } from "@/app/components/home-card-grid";
import { gridSpanFor } from "@/app/components/hairline-grid";
import StaggerGrid from "@/app/components/stagger-grid";
import { formatJalaliDate } from "@/app/lib/date";

export const metadata = pageMetadata({
  path: "/multimedia",
  title: "چندرسانه",
  description: "محتوای صوتی و تصویری نیلوفر و برنامهٔ ادبیات جهان را در بخش چندرسانه ببینید و بشنوید.",
});

export default function MultimediaPage() {
  const items = getMultimediaItems();
  const articles = getArticlesBySection("multimedia");

  return (
    <div className="px-4 py-4 sm:px-6 lg:px-8">
      <h1 className="text-4xl font-bold">چندرسانه</h1>
      <p className="mt-2 text-lg text-[#4a4a4a]">ویدیوها و محتوای چندرسانه‌ای نیلوفر.</p>

      <div className="mt-5">
        {items.length > 0 ? (
          <StaggerGrid className="hairline-grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item, i) => {
              const span = gridSpanFor(i, items.length, 3);
              return (
                <a
                  key={item.url}
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  style={{ gridColumn: `span ${span} / span ${span}` }}
                  className="group flex h-full flex-col bg-white transition duration-200 hover:bg-[var(--panel)]"
                >
                  <div className="hairline-cell flex flex-1 flex-col">
                    <p className="text-sm text-[#6b6b6b]">{formatJalaliDate(item.date)}</p>
                    <h3 className="mt-1 text-xl font-bold transition duration-200 group-hover:text-[var(--accent)]">
                      {item.title}
                    </h3>
                    <p className="mt-3 text-[17px] leading-8 text-[#333333]">{item.description}</p>
                  </div>
                </a>
              );
            })}
          </StaggerGrid>
        ) : articles.length === 0 ? (
          <div className="border border-dashed border-[var(--hairline)] py-16 text-center text-[#6b6b6b]">
            <p className="text-xl font-semibold text-[#111111]">به‌زودی</p>
            <p className="mt-2 text-base">محتوای چندرسانه‌ای نیلوفر به‌زودی اینجا منتشر می‌شود.</p>
          </div>
        ) : null}
      </div>
      {articles.length > 0 && <PatternCardGrid articles={articles} className="mt-8" />}
    </div>
  );
}
