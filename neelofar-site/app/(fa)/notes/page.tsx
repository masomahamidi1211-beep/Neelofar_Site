import { pageMetadata } from "@/app/lib/seo";
import { getAllArticles, getHomepage } from "@/app/lib/content-server";
import { PatternCardGrid } from "@/app/components/home-card-grid";

export const metadata = pageMetadata({
  path: "/notes",
  title: "یادداشت‌ها",
  description: "یادداشت‌ها، داستان‌ها و ترجمه‌های ادبی منتشرشده در نیلوفر، رسانهٔ برنامهٔ ادبیات جهان، را بخوانید.",
});

export default function NotesPage() {
  // Texts listed under "notesPage.hidden" in content/homepage.json (editable
  // at /admin) are left out of this listing; they remain published.
  const hidden = new Set(getHomepage().notesPage?.hidden ?? []);
  const articles = getAllArticles().filter((a) => !hidden.has(a.slug));

  return (
    <div className="px-4 py-4 sm:px-6 lg:px-8">
      <h1 className="text-4xl font-bold">یادداشت‌ها</h1>
      <p className="mt-2 text-lg text-[#4a4a4a]">تمام مقاله‌های نیلوفر، به ترتیب ویژه‌نامه.</p>

      {/* Three cards, one wide card, three, one, three. */}
      <PatternCardGrid articles={articles} className="mt-6" />
    </div>
  );
}
