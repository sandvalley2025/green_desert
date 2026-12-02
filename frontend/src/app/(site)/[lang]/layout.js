import { Suspense } from "react";
import { notFound } from "next/navigation";
import { lang as getLang } from "next/root-params";
import "../../globals.css";
import { alexandria, plex } from "@/lib/fonts";
import { LOCALES, SITE_URL, dirOf, hasLocale } from "@/lib/config";
import { getSite } from "@/lib/data";
import { getDictionary } from "@/lib/dictionaries";
import { pick } from "@/lib/helpers";
import { buildMetadata } from "@/lib/seo";
import { MotionProvider } from "@/components/site/motion";
import Chrome from "@/components/site/Chrome";
import Preloader from "@/components/site/Preloader";

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata() {
  const lang = await getLang();
  if (!hasLocale(lang)) return {};
  const site = await getSite();
  const siteName = pick(site?.settings?.general?.siteName, lang) || "Green Desert";
  const title = pick(site?.settings?.seo?.defaultTitle, lang) || siteName;
  const fav = site?.settings?.general?.favicon?.files?.[0]?.url;
  return {
    metadataBase: new URL(SITE_URL),
    ...buildMetadata({ site, lang, title: undefined }),
    title: { default: title, template: `%s | ${siteName}` },
    applicationName: siteName,
    ...(fav ? { icons: { icon: fav } } : {}),
  };
}

export const viewport = { themeColor: "#2D5A22", width: "device-width", initialScale: 1 };

function Fallback() {
  return <div className="min-h-screen bg-cream" aria-busy="true" />;
}

export default async function SiteLayout({ children }) {
  const lang = await getLang();
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  return (
    <html lang={lang} dir={dirOf(lang)} className={`${alexandria.variable} ${plex.variable}`}>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:font-semibold">
          {t.meta.skip}
        </a>
        <Preloader label={t.meta.loading} hint={t.meta.loadingHint} />
        <MotionProvider>
          <Suspense fallback={<Fallback />}>
            <Chrome lang={lang}>{children}</Chrome>
          </Suspense>
        </MotionProvider>
      </body>
    </html>
  );
}
