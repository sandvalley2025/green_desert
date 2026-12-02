import Link from "next/link";
import { getDictionary } from "@/lib/dictionaries";
import { lang as getLang } from "next/root-params";

export default async function NotFound() {
  const lang = (await getLang()) === "ar" ? "ar" : "en";
  const t = getDictionary(lang);
  return (
    <section className="grid min-h-[70vh] place-items-center px-6 py-24 text-center">
      <div className="flex max-w-md flex-col items-center gap-4">
        <div className="font-heading text-[96px] font-extrabold leading-none text-leaf">404</div>
        <h1 className="m-0 font-heading text-3xl font-bold text-forest-deep">{t.notFound.title}</h1>
        <p className="m-0 text-body-muted">{t.notFound.text}</p>
        <Link href={`/${lang}`} className="gd-btn mt-2 rounded-full border-2 border-leaf px-8 py-2.5 font-bold text-leaf-text no-underline">
          {t.notFound.home}
        </Link>
      </div>
    </section>
  );
}
