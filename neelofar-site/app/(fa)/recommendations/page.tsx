import { pageMetadata } from "@/app/lib/seo";
import { getBookRecommendations } from "@/app/lib/content-server";
import RecommendationsClient from "./RecommendationsClient";
import { SectionArticles } from "@/app/components/section-articles";

export const metadata = pageMetadata({
  path: "/recommendations",
  title: "توصیه‌های کتاب",
  description: "پیشنهادهای نیلوفر برای رمان‌خوانی و آشنایی با نویسندگان و آثار ادبی جهان را مرور کنید.",
});

export default function RecommendationsPage() {
  const books = getBookRecommendations();

  return (
    <>
      <RecommendationsClient books={books} />
      <div className="px-4 pb-8 sm:px-6 lg:px-8">
        <SectionArticles section="recommendations" />
      </div>
    </>
  );
}
