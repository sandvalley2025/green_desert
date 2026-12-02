import { Suspense } from "react";
import { notFound } from "next/navigation";
import { lang as getLang } from "next/root-params";
import { LOCALES, hasLocale } from "@/lib/config";
import { getArticle, getArticles, getSite, getSitemapData } from "@/lib/data";
import { getDictionary } from "@/lib/dictionaries";
import { jsonLd, pick } from "@/lib/helpers";
import { articleJsonLd, buildMetadata } from "@/lib/seo";
import { TopBar } from "@/components/site/Header";
import { ArticleView } from "@/components/site/Blog";

export async function generateStaticParams() {
  const articles = await getSitemapData();
  const list = articles.length ? articles : [{ slug: "_" }]; // keeps the route statically analysable when the API is empty/unreachable
  return LOCALES.flatMap((lang) => list.map((a) => ({ lang, slug: a.slug })));
}

export async function generateMetadata({ params }) {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) return {};
  const [site, a] = await Promise.all([getSite(), getArticle(slug)]);
  if (!a) return { title: "404" };
  if (a.unavailable) return {}; // API down: keep the layout's default title
  return buildMetadata({
    site,
    lang,
    path: `/blog/${slug}`,
    title: pick(a.seo?.title, lang) || pick(a.title, lang),
    description: pick(a.seo?.description, lang) || pick(a.excerpt, lang),
    media: a.cover,
    type: "article",
    publishedTime: a.publishedAt,
    modifiedTime: a.updatedAt,
  });
}

// The slug is URL data: reading it (and fetching the article) happens inside <Suspense> so the page
// frame (header) is part of the instant shell and only the article streams in. The locale comes from
// next/root-params (like the layout), which doesn't make the frame depend on `params`.
async function Article({ params, site, lang, t }) {
  const { slug } = await params;
  const [article, all] = await Promise.all([getArticle(slug), getArticles(8)]);
  if (!article) notFound();
  if (article.unavailable) throw new Error("Article API unavailable"); // → [lang]/error.js (retry), not a 404
  const related = all.filter((x) => x.slug !== slug).slice(0, 3);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(articleJsonLd(site, article, lang)) }} />
      <ArticleView site={site} article={article} related={related} lang={lang} t={t} />
    </>
  );
}

/** Placeholder while the article streams in (same frame as ArticleView). */
function ArticleSkeleton() {
  const bar = "rounded-full bg-[#E6E2D8] motion-safe:animate-pulse";
  return (
    <div className="px-[5%] pb-[72px] pt-10" aria-busy="true">
      <div className="mx-auto flex max-w-[1100px] flex-col gap-7">
        <div className={`h-4 w-48 ${bar}`} />
        <div className="flex max-w-[820px] flex-col gap-4">
          <div className={`h-7 w-28 ${bar}`} />
          <div className={`h-10 w-full ${bar}`} />
          <div className={`h-10 w-2/3 ${bar}`} />
          <div className={`h-4 w-56 ${bar}`} />
        </div>
        <div className="h-[clamp(240px,42vw,520px)] w-full rounded-[28px] bg-[#E6E2D8] motion-safe:animate-pulse" />
        <div className="flex max-w-[760px] flex-col gap-3">
          {[100, 96, 92, 98, 60].map((w, i) => (
            <div key={i} className={`h-4 ${bar}`} style={{ width: `${w}%` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

export default async function ArticlePage({ params }) {
  const lang = await getLang();
  if (!hasLocale(lang)) notFound();
  const site = await getSite();
  if (!site) return null; // Chrome shows the "unavailable" state
  const t = getDictionary(lang);
  return (
    <>
      <TopBar site={site} lang={lang} t={t} />
      <Suspense fallback={<ArticleSkeleton />}>
        <Article params={params} site={site} lang={lang} t={t} />
      </Suspense>
    </>
  );
}
