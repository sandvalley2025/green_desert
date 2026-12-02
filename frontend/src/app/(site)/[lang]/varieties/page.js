import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale } from "@/lib/config";
import { getSite } from "@/lib/data";
import { getDictionary } from "@/lib/dictionaries";
import { pick } from "@/lib/helpers";
import { buildMetadata } from "@/lib/seo";
import { TopBar } from "@/components/site/Header";
import VarietiesBrowser from "@/components/site/VarietiesBrowser";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const site = await getSite();
  const t = getDictionary(lang);
  return buildMetadata({
    site,
    lang,
    path: "/varieties",
    title: pick(site?.content?.varieties?.allTitle, lang) || t.nav.crops,
    description: t.variety.pageText,
    // share image: the first crop's photo (falls back to Settings → SEO share image)
    media: site?.crops?.find((c) => c.image)?.image,
  });
}

export default async function VarietiesPage({ params }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const site = await getSite();
  if (!site) return null; // Chrome shows the "unavailable" state
  const t = getDictionary(lang);
  const title = pick(site.content.varieties?.allTitle, lang) || t.nav.crops;

  return (
    <>
      <TopBar site={site} lang={lang} t={t} />
      <section className="bg-cream px-[5%] pb-[84px] pt-10">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-8">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-sm text-soft">
            <Link href={`/${lang}`} className="no-underline hover:underline">{t.article.home}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page" className="font-semibold text-forest-deep">{title}</span>
          </nav>
          <header className="flex flex-col gap-3">
            <h1 className="m-0 font-heading text-[clamp(28px,3.4vw,46px)] font-extrabold leading-[1.35] text-forest-deep">{title}</h1>
            <p className="m-0 max-w-[40em] text-[17px] text-body-muted">{t.variety.pageText}</p>
          </header>
          <VarietiesBrowser crops={site.crops} varieties={site.varieties} lang={lang} t={t} allLabel={pick(site.content.crops?.allButton, lang) || title} />
        </div>
      </section>
    </>
  );
}
