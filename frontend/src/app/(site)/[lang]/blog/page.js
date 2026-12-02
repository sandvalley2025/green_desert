import { notFound } from "next/navigation";
import { hasLocale } from "@/lib/config";
import { getArticles, getSite } from "@/lib/data";
import { getDictionary } from "@/lib/dictionaries";
import { pick } from "@/lib/helpers";
import { buildMetadata } from "@/lib/seo";
import { TopBar } from "@/components/site/Header";
import { BlogIndex } from "@/components/site/Blog";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const site = await getSite();
  const seo = site?.content?.seo?.blog;
  return buildMetadata({
    site,
    lang,
    path: "/blog",
    title: pick(seo?.title, lang) || pick(site?.content?.blog?.title, lang),
    description: pick(seo?.description, lang) || pick(site?.content?.blog?.text, lang),
  });
}

export default async function BlogPage({ params }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [site, articles] = await Promise.all([getSite(), getArticles(60)]);
  if (!site) return null;
  const t = getDictionary(lang);
  return (
    <>
      <TopBar site={site} lang={lang} t={t} />
      <BlogIndex site={site} articles={articles} lang={lang} t={t} />
    </>
  );
}
