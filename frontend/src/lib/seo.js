import { LOCALES, SITE_URL } from "./config";
import { absUrl, pick } from "./helpers";

const bestImage = (media) => media?.files?.length ? media.files[media.files.length - 1] : null;

/** Per-page metadata with canonical, hreflang alternates, Open Graph and Twitter cards. */
export function buildMetadata({ site, lang, path = "", title, description, media, type = "website", publishedTime, modifiedTime }) {
  const s = site?.settings;
  const siteName = pick(s?.general?.siteName, lang) || "Green Desert";
  const desc = description || pick(s?.seo?.defaultDescription, lang);
  const img = bestImage(media) || bestImage(s?.seo?.ogImage);
  const languages = Object.fromEntries(LOCALES.map((l) => [l, `/${l}${path}`]));
  languages["x-default"] = `/en${path}`;
  const og = {
    type,
    siteName,
    title: title || siteName,
    description: desc,
    url: `/${lang}${path}`,
    locale: lang === "ar" ? "ar_EG" : "en_US",
    alternateLocale: lang === "ar" ? ["en_US"] : ["ar_EG"],
    images: img ? [{ url: absUrl(SITE_URL, img.url), width: img.w, height: img.h }] : undefined,
    ...(type === "article" ? { publishedTime, modifiedTime } : {}),
  };
  return {
    title: title || undefined,
    description: desc,
    keywords: pick(s?.seo?.keywords, lang) || undefined,
    alternates: { canonical: `/${lang}${path}`, languages },
    openGraph: og,
    twitter: { card: img ? "summary_large_image" : "summary", title: og.title, description: desc, images: og.images?.map((i) => i.url) },
    robots: s?.seo?.robotsIndex === false ? { index: false, follow: false } : undefined,
  };
}

export function organizationJsonLd(site, lang) {
  const g = site.settings.general;
  const logo = bestImage(g.logo);
  const sameAs = Object.values(g.social || {}).filter((v) => /^https?:/.test(v || ""));
  return [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: pick(g.siteName, lang),
      url: `${SITE_URL}/${lang}`,
      logo: logo ? absUrl(SITE_URL, logo.url) : undefined,
      email: g.emails?.[0] || undefined,
      telephone: g.phones?.[0] || undefined,
      sameAs: sameAs.length ? sameAs : undefined,
    },
    ...(site.branches || []).map((b) => ({
      "@context": "https://schema.org",
      "@type": "LocalBusiness",
      name: `${pick(g.siteName, lang)} — ${pick(b.city, lang)}`,
      address: { "@type": "PostalAddress", streetAddress: pick(b.address, lang), addressLocality: pick(b.city, lang), addressCountry: "EG" },
      telephone: b.phones?.[0],
      url: `${SITE_URL}/${lang}`,
    })),
    { "@context": "https://schema.org", "@type": "WebSite", name: pick(g.siteName, lang), url: `${SITE_URL}/${lang}`, inLanguage: lang },
  ];
}

export function articleJsonLd(site, article, lang) {
  const img = bestImage(article.cover);
  return [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: pick(article.title, lang),
      description: pick(article.excerpt, lang),
      image: img ? [absUrl(SITE_URL, img.url)] : undefined,
      datePublished: article.publishedAt,
      dateModified: article.updatedAt || article.publishedAt,
      inLanguage: lang,
      mainEntityOfPage: `${SITE_URL}/${lang}/blog/${article.slug}`,
      author: { "@type": "Organization", name: pick(site.settings.general.siteName, lang) },
      publisher: { "@type": "Organization", name: pick(site.settings.general.siteName, lang) },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: lang === "ar" ? "الرئيسية" : "Home", item: `${SITE_URL}/${lang}` },
        { "@type": "ListItem", position: 2, name: lang === "ar" ? "الأخبار والنصائح" : "News & tips", item: `${SITE_URL}/${lang}/blog` },
        { "@type": "ListItem", position: 3, name: pick(article.title, lang), item: `${SITE_URL}/${lang}/blog/${article.slug}` },
      ],
    },
  ];
}
