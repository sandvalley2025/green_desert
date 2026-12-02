import { LOCALES, SITE_URL } from "@/lib/config";
import { getSitemapData } from "@/lib/data";

const alt = (path) => ({ languages: Object.fromEntries(LOCALES.map((l) => [l, `${SITE_URL}/${l}${path}`])) });

export default async function sitemap() {
  const articles = await getSitemapData();
  const pages = ["", "/varieties", "/blog"].flatMap((path) =>
    LOCALES.map((l) => ({ url: `${SITE_URL}/${l}${path}`, changeFrequency: path ? "weekly" : "monthly", priority: path ? 0.7 : 1, alternates: alt(path) })),
  );
  const posts = articles.flatMap((a) =>
    LOCALES.map((l) => ({ url: `${SITE_URL}/${l}/blog/${a.slug}`, lastModified: a.updatedAt, changeFrequency: "monthly", priority: 0.6, alternates: alt(`/blog/${a.slug}`) })),
  );
  return [...pages, ...posts];
}
