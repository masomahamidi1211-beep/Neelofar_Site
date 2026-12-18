import { pageMetadata } from "@/app/lib/seo";
import { getArticlesBySection } from "@/app/lib/content-server";
import { PatternCardGrid } from "@/app/components/home-card-grid";

export const metadata = pageMetadata({
  path: "/notes",
  title: "یادداشت‌ها",
  description: "یادداشت‌ها، داستان‌ها و ترجمه‌های ادبی منتشرشده در نیلوفر، رسانهٔ برنامهٔ ادبیات جهان، را بخوانید.",
});

export default function NotesPage() {
  const articles = getArticlesBySection("notes");

  return (
    <div className="px-4 py-4 sm:px-6 lg:px-8">
      <h1 className="text-4xl font-bold">یادداشت‌ها</h1>
      <p className="mt-2 text-lg text-[#4a4a4a]">یادداشت‌ها، مقاله‌ها و روایت‌های نیلوفر.</p>

      {/* Three cards, one wide card, three, one, three. */}
      <PatternCardGrid articles={articles} className="mt-6" />
    </div>
  );
}
