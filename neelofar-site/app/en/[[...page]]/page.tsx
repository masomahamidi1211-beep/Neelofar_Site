import Link from "next/link";
import { notFound } from "next/navigation";
import SiteStructuredData from "@/app/components/site-structured-data";
import { pageMetadata } from "@/app/lib/seo";
import { bilingualPaths, englishPath } from "@/app/lib/site-url";

const pages = {
  "/": {
    title: "Neelofar",
    description: "Neelofar is the World Literature Program’s publication for Afghan literature, with essays, fiction, translations, and conversations by women and girls from Afghanistan.",
    paragraphs: [
      "Neelofar is the publication of the World Literature Program. We publish essays, fiction, translations, and interviews, including work by women and girls from Afghanistan.",
      "Explore the Persian publication for featured writing, special issues, and literary conversations.",
    ],
  },
  "/about": {
    title: "About Neelofar",
    description: "Learn how Neelofar and the World Literature Program support reading, writing, and literary discussion among girls in Afghanistan.",
    paragraphs: [
      "The World Literature Program is a cultural and educational initiative founded in exile in 2023 by a group of Afghan citizens. It creates opportunities for girls in Afghanistan to read, reflect, and discuss literature, and it also explores Afghan literary work.",
      "Since its founding, the program has welcomed hundreds of girls from across Afghanistan to online sessions on novels, writing, and sharing lived experience. Participants exchange ideas, develop their literary skills, and explore how to express their own perspectives in writing.",
      "Neelofar publishes work developed through the program and welcomes submissions from other writers. It introduces readers to Afghan literature and to the experiences, perspectives, and creative work of Afghan women and girls.",
      "Volunteers carry out most of the program’s activities to promote literature and create space for open discussion.",
    ],
  },
  "/contact": {
    title: "Contact Neelofar",
    description: "Get in touch with Neelofar and the World Literature Program by email or through their social media channels.",
    paragraphs: ["You can reach Neelofar and the World Literature Program by email or on social media."],
  },
};

type PageProps = { params: Promise<{ page?: string[] }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return bilingualPaths.map((path) => ({ page: path === "/" ? [] : [path.slice(1)] }));
}

async function getPage(params: PageProps["params"]) {
  const { page = [] } = await params;
  const path = bilingualPaths.find((candidate) => candidate === `/${page.join("/")}`);
  if (!path) notFound();
  return { path, ...pages[path] };
}

export async function generateMetadata({ params }: PageProps) {
  const { path, title, description } = await getPage(params);
  return pageMetadata({ path: englishPath(path), persianPath: path, title, description, language: "en" });
}

export default async function EnglishPage({ params }: PageProps) {
  const { path, title, paragraphs } = await getPage(params);

  return (
    <article className="max-w-3xl rounded-xl border border-[var(--line)] bg-white p-6 sm:p-10">
      <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[var(--line)] pb-5">
        <h1 className="text-3xl font-bold text-[var(--title)] sm:text-4xl">{title}</h1>
        <Link href={path} hrefLang="fa" lang="fa" dir="rtl" className="baru-focus text-sm font-semibold underline">
          فارسی
        </Link>
      </div>
      <div className="mt-6 space-y-4 text-base leading-relaxed sm:text-lg">
        {paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      </div>
      {path === "/" && (
        <>
          <SiteStructuredData />
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-3 font-semibold">
            <li><Link href="/notes" hrefLang="fa" className="baru-focus underline">Essays and fiction (Persian)</Link></li>
            <li><Link href="/special" hrefLang="fa" className="baru-focus underline">Special issues (Persian)</Link></li>
            <li><Link href="/conversations" hrefLang="fa" className="baru-focus underline">Interviews (Persian)</Link></li>
          </ul>
        </>
      )}
      {path === "/contact" && (
        <ul className="mt-6 space-y-2 break-words">
          <li><a href="mailto:worldliteratureprogram@gmail.com" className="baru-focus underline">worldliteratureprogram@gmail.com</a></li>
          <li><a href="https://t.me/worldliteratureprogram" className="baru-focus underline">Telegram</a></li>
          <li><a href="https://www.facebook.com/share/1DC6n4DkeW/?mibextid=wwXIfr" className="baru-focus underline">Facebook</a></li>
          <li><a href="https://www.instagram.com/worldliteratureprogram" className="baru-focus underline">Instagram</a></li>
        </ul>
      )}
    </article>
  );
}
