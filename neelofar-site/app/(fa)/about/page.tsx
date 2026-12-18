import { pageMetadata } from "@/app/lib/seo";
import { SectionArticles } from "@/app/components/section-articles";
export const metadata = pageMetadata({
  path: "/about",
  title: "دربارهٔ نیلوفر",
  description: "با نیلوفر و برنامهٔ ادبیات جهان، ابتکاری برای ترویج مطالعه، نویسندگی و گفت‌وگوی ادبی میان دختران افغانستان، آشنا شوید.",
});

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-12 lg:py-16">
      {/* Main Header Container */}
      <div className="border border-[var(--line)] bg-[var(--bg)] p-8 sm:p-12 shadow-sm">
        <h1 className="text-3xl sm:text-4xl font-bold text-[var(--title)] mb-6 border-b border-[var(--line)] pb-4">
          دربارهٔ نیلوفر
        </h1>
        
        {/* Paragraph 1 */}
        <p className="text-base sm:text-lg text-[var(--ink)] leading-[2.1] text-justify mb-6">
          برنامه‌ی ادبیات جهان ابتکاری فرهنگی و آموزشی است که در سال ۲۰۲۳، در
          تبعید و به همت جمعی خودجوش از شهروندان افغانستان شکل گرفته است. این برنامه می‌کوشد
          با گسترش فرهنگ مطالعه و ایجاد فرصت برای خواندن، اندیشیدن و گفت‌وگو، به رشد فکری
          و پرورش توانایی‌های ادبی دختران افغانستان یاری رساند. پرداختن به ادبیات
          افغانستان نیز بخشی از حوزه‌ی کاری این برنامه است.
        </p>

        {/* Paragraph 2 */}
        <p className="text-base sm:text-lg text-[var(--ink)] leading-[2.1] text-justify mb-6">
          برنامه‌ی ادبیات جهان از آغاز فعالیت تاکنون، میزبان صدها دختر از سراسر افغانستان در نشست‌های آنلاین رمان‌خوانی،
          نویسندگی، گفت‌وگو و روایت تجربه‌های زیسته بوده است. این نشست‌ها بستری برای
          آموختن، تبادل دیدگاه و بیان آزادانه فراهم آورده‌اند؛ بستری که در آن شرکت‌کنندگان
          می‌توانند توانایی‌های فکری و ادبی خود را پرورش دهند، صدای مستقل خویش را بیابند
          و اندیشه‌ها و دریافت‌هایشان را در قالب نوشتار بازتاب دهند.
        </p>

        {/* Paragraph 3 */}
        <p className="text-base sm:text-lg text-[var(--ink)] leading-[2.1] text-justify">
          بنگاه نشراتی نیلوفر، رسانه‌ی نشراتی برنامه‌ی ادبیات جهان و بازتاب‌دهنده‌ی
          دستاوردهای آن است. این وب‌سایت، در کنار انتشار آثار برآمده از فعالیت‌های برنامه،
          پذیرای نوشته‌ها و یادداشت‌های دیگر نویسندگان نیز خواهد بود. نیلوفر می‌کوشد با
          ایجاد فضایی گسترده برای انتشار آثار ادبی و فکری، مخاطبان را با جهان زیسته،
          دیدگاه‌ها و آفرینش‌های زنان و دختران افغانستان و نیز با ادبیات این سرزمین آشنا
          سازد.
        </p>
      </div>

      {/* Optional Highlight Card */}
      <div className="mt-8 border border-[var(--line)] bg-[var(--cream)] p-6 sm:p-8">
        <p className="text-sm text-[var(--muted)] leading-relaxed text-justify">
          همه‌‌ی فعالیت‌های این برنامه عمدتاً به صورت رضاکارانه و با هدف ترویج ادبیات و ایجاد فضای گفت‌وگوی آزاد صورت می‌گیرد.
        </p>
      </div>
      <SectionArticles section="about" />
    </div>
  );
}
