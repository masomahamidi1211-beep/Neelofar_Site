import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "صفحه پیدا نشد | نیلوفر",
  description: "صفحهٔ درخواستی در وب‌سایت نیلوفر پیدا نشد.",
};

export default function NotFound() {
  return (
    <section className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-bold">صفحه پیدا نشد</h1>
      <p className="mt-4">صفحهٔ درخواستی در وب‌سایت نیلوفر پیدا نشد.</p>
      <Link href="/" className="baru-focus mt-6 inline-block underline">
        بازگشت به صفحهٔ اصلی
      </Link>
    </section>
  );
}
