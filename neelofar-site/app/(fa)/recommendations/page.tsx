import { pageMetadata } from "@/app/lib/seo";
import { getBookRecommendations } from "@/app/lib/content-server";
import RecommendationsClient from "./RecommendationsClient";

export const metadata = pageMetadata({
  path: "/recommendations",
  title: "توصیه‌های کتاب",
  description: "پیشنهادهای نیلوفر برای رمان‌خوانی و آشنایی با نویسندگان و آثار ادبی جهان را مرور کنید.",
});

export default function RecommendationsPage() {
  const books = getBookRecommendations();

  return <RecommendationsClient books={books} />;
}
