import Link from "next/link";
import Pixels from "./Pixels";
import ScrollTop from "./ScrollTop";
import { StickyHeader } from "./Header";
import { ContactSection, Footer, MessageSection } from "./Footer";
import { getSite } from "@/lib/data";
import { getDictionary } from "@/lib/dictionaries";

/** Shared page frame: page content + contact section + footer + tracking scripts. */
export default async function Chrome({ lang, children }) {
  const site = await getSite();
  const t = getDictionary(lang);
  if (!site) {
    return (
      <main id="main" className="grid min-h-screen place-items-center p-8 text-center">
        <div>
          <h1 className="font-heading text-3xl font-bold text-forest-deep">{t.error.title}</h1>
          <Link href={`/${lang}`} className="mt-4 inline-block rounded-full border-2 border-leaf px-8 py-2 font-bold text-leaf-text">
            {t.error.retry}
          </Link>
        </div>
      </main>
    );
  }
  return (
    <>
      <StickyHeader site={site} lang={lang} t={t} />
      <main id="main">{children}</main>
      <ContactSection site={site} lang={lang} />
      <MessageSection lang={lang} t={t} />
      <Footer site={site} lang={lang} t={t} />
      <ScrollTop label={t.backToTop} />
      <Pixels pixels={site.settings.pixels} />
    </>
  );
}
