import { notFound } from "next/navigation";
import { getForms } from "@/app/lib/content-server";
import { ProgramDescription } from "../program-description";
import { pageMetadata } from "@/app/lib/seo";

const labels: Record<string, string> = {
  kabul: "کابل",
  herat: "هرات",
  balkh: "بلخ",
  bamyan: "بامیان",
  collaboration: "همکاری با ما",
};

// Per-province round announcement -- only rendered where set.
const roundAnnouncements: Record<string, string> = {
  kabul: "درخواست‌نامهٔ دور ششم برنامه ادبیات جهان در کابل باز است.",
  balkh: "درخواست‌نامهٔ دور چهارم برنامه ادبیات جهان در مزار شریف باز است.",
};

const SHARED_BANNER =
  "دو دور جدید برنامه ادبیات جهان به‌زودی در کابل و مزار شریف آغاز می‌شود. درخواست‌نامه‌های ما تا ۱۰ اسد برای هر دو ولایت باز است. لطفاً درخواست‌نامه‌ها را با دخترانِ ۱۷ تا ۲۲ ساله که به ادبیات و کتاب‌خوانی علاقه‌مند هستند، به اشتراک بگذارید.";

// lnkd.in short links route through a bot-detection challenge page that
// refuses to render inside an iframe (confirmed directly -- both URLs
// 403 with a reCAPTCHA "checking your browser" page instead of the
// form), so these two open in a new tab instead of embedding.
const NO_IFRAME_SLUGS = new Set(["kabul", "balkh"]);

export async function generateStaticParams() {
  return Object.keys(getForms()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!Object.hasOwn(getForms(), slug)) notFound();
  const title = labels[slug] ?? slug;
  return pageMetadata({
    path: `/forms/${encodeURIComponent(slug)}`,
    title: `درخواست‌نامهٔ ${title}`,
    description: `اطلاعات درخواست‌نامهٔ «${title}» برای برنامهٔ ادبیات جهان را در نیلوفر بخوانید.`,
  });
}

export default async function FormPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const forms = getForms();

  if (!Object.hasOwn(forms, slug)) {
    notFound();
  }

  const url: string | null = forms[slug];
  const announcement = roundAnnouncements[slug];
  const showSharedBanner = slug === "kabul" || slug === "balkh";

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <h1 className="text-4xl font-bold">{labels[slug] ?? slug}</h1>

      {announcement && <p className="mt-4 text-xl font-semibold text-[var(--accent)]">{announcement}</p>}

      {showSharedBanner && (
        <div className="mt-4 border border-[var(--accent)] bg-[var(--accent)]/5 p-5">
          <p className="text-base leading-8 text-[#333333]">{SHARED_BANNER}</p>
        </div>
      )}

      {slug === "collaboration" ? (
        <p className="mt-4 text-xl leading-8 text-[#4a4a4a]">
          نیلوفر را جمعی از پژوهشگران، نویسندگان و دوستداران فرهنگ عمدتاً به صورت رضاکارانه پیش می‌برند. در صورت
          علاقمندی به همکاری با ما، از طریق ارسال فرم زیرین می‌توانید با ما به تماس شوید.
        </p>
      ) : (
        <ProgramDescription className="mt-6" />
      )}

      {/* Registration -- always the last thing on the page. */}
      <h2 className="mt-10 border-t border-[var(--hairline)] pt-8 text-2xl font-bold">
        {slug === "collaboration" ? "فرم همکاری" : "ثبت‌نام"}
      </h2>

      {!url ? (
        <div className="mt-4 border border-dashed border-[var(--hairline)] py-12 text-center text-[#6b6b6b]">
          <p className="text-xl font-semibold text-[#111111]">به‌زودی</p>
          <p className="mt-2 text-base">
            {slug === "collaboration"
              ? "فرم همکاری با ما به‌زودی فعال می‌شود."
              : "فرم درخواست‌نامهٔ این بخش به‌زودی فعال می‌شود."}
          </p>
        </div>
      ) : NO_IFRAME_SLUGS.has(slug) ? (
        <div className="mt-4">
          <p className="text-justify text-lg leading-9 text-[#333333]">
            برای ثبت‌نام در برنامه‌ی ادبیات جهان در {labels[slug]}، فرم درخواست‌نامه را پر کنید. فرم در یک صفحه‌ی
            جدید باز می‌شود.
          </p>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-block bg-[var(--accent)] px-6 py-3 text-base font-semibold text-white transition duration-200 hover:opacity-85"
          >
            ثبت‌نام در {labels[slug]} ↗
          </a>
        </div>
      ) : (
        <div className="mt-4 aspect-[3/4] w-full border border-[var(--hairline)] sm:aspect-[4/3]">
          <iframe src={url} loading="lazy" className="h-full w-full" title={labels[slug]} />
        </div>
      )}
    </div>
  );
}
