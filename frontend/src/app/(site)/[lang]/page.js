import { notFound } from "next/navigation";
import { hasLocale } from "@/lib/config";
import { getArticles, getSite } from "@/lib/data";
import { getDictionary } from "@/lib/dictionaries";
import { jsonLd, pick } from "@/lib/helpers";
import { buildMetadata, organizationJsonLd } from "@/lib/seo";
import { Branches, Hero, IntroStats, Mission, Partners } from "@/components/site/HomeSections";
import CropsVarieties from "@/components/site/CropsVarieties";
import { NewsCarousel } from "@/components/site/News";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const site = await getSite();
  const seo = site?.content?.seo?.home;
  return buildMetadata({
    site,
    lang,
    path: "",
    title: { absolute: pick(seo?.title, lang) || pick(site?.settings?.seo?.defaultTitle, lang) || "Green Desert" },
    description: pick(seo?.description, lang),
    media: site?.content?.hero?.image,
  });
}

export default async function HomePage({ params }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [site, articles] = await Promise.all([getSite(), getArticles(8)]);
  if (!site) return null; // Chrome shows the "unavailable" state
  const t = getDictionary(lang);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(organizationJsonLd(site, lang)) }} />
      <Hero site={site} lang={lang} t={t} />
      <IntroStats site={site} lang={lang} />
      <Mission site={site} lang={lang} />
      <CropsVarieties crops={site.crops} varieties={site.varieties} content={site.content} lang={lang} t={t} />
      <Partners site={site} lang={lang} t={t} />
      <Branches site={site} lang={lang} />
      {articles.length > 0 && (
        <NewsCarousel articles={articles} lang={lang} t={t} title={pick(site.content.news?.title, lang)} allButton={pick(site.content.news?.allButton, lang)} />
      )}
    </>
  );
}
