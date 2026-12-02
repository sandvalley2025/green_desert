import Link from "next/link";
import Img from "./Img";
import { NavLinks } from "./Nav";
import StickyBar from "./StickyBar";
import { pick } from "@/lib/helpers";

export function navItems(lang, t) {
  return [
    { label: t.nav.crops, href: `/${lang}#crops` },
    { label: t.nav.partners, href: `/${lang}#partners` },
    { label: t.nav.mission, href: `/${lang}#mission` },
    { label: t.nav.blog, href: `/${lang}/blog` },
    { label: t.nav.branches, href: `/${lang}#branches` },
    { label: t.nav.contact, href: `/${lang}#message` },
  ];
}

export function Logo({ site, lang, height = 60 }) {
  const media = site?.settings?.general?.logo;
  const name = pick(site?.settings?.general?.siteName, lang) || "Green Desert";
  return media ? (
    <Img media={media} lang={lang} alt={name} fill={false} priority sizes="240px" style={{ height, width: "auto" }} />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/images/logo.png" alt={name} style={{ height, width: "auto" }} className="block" />
  );
}

/** Header placed over the hero image (home page). */
export function HeroHeader({ site, lang, t }) {
  return (
    <div className="relative flex flex-wrap items-start justify-between gap-4">
      <Link href={`/${lang}`} aria-label={t.meta.siteName} className="block rounded-es-[28px] bg-[#FAF8F3] px-5 pb-4 pt-[18px] sm:px-8">
        <Logo site={site} lang={lang} height={60} />
      </Link>
      <div className="px-5 pt-6 sm:px-10 sm:pt-10">
        <NavLinks
          items={navItems(lang, t)}
          tone="light"
          lang={lang}
          menuLabel={t.nav.menu}
          closeLabel={t.nav.close}
          navLabel={t.nav.label}
          langLabel={t.lang.switchLabel}
          langText={t.lang.switchTo}
        />
      </div>
    </div>
  );
}

/** Pinned compact header that appears once the page's own header is scrolled away (all pages). */
export function StickyHeader({ site, lang, t }) {
  return (
    <StickyBar>
      <TopBar site={site} lang={lang} t={t} compact />
    </StickyBar>
  );
}

/** Slim white header for inner pages (blog, article, varieties); `compact` = the pinned version. */
export function TopBar({ site, lang, t, compact = false }) {
  return (
    <header className="relative border-b border-[#E6E2D8] bg-white">
      <div className={`mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-x-8 gap-y-3 px-[5%] ${compact ? "py-2" : "py-3.5"}`}>
        <Link href={`/${lang}`} aria-label={t.meta.siteName} className="block">
          <Logo site={site} lang={lang} height={compact ? 40 : 48} />
        </Link>
        <NavLinks
          items={navItems(lang, t)}
          tone="dark"
          lang={lang}
          menuLabel={t.nav.menu}
          closeLabel={t.nav.close}
          navLabel={t.nav.label}
          langLabel={t.lang.switchLabel}
          langText={t.lang.switchTo}
        />
      </div>
    </header>
  );
}
