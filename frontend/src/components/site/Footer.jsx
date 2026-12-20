import Link from "next/link";
import { FaFacebookF, FaInstagram, FaYoutube, FaWhatsapp, FaXTwitter, FaLinkedinIn, FaTiktok } from "react-icons/fa6";
import Img from "./Img";
import ContactForm from "./ContactForm";
import { CropLink } from "./Nav";
import { Logo } from "./Header";
import { Reveal } from "./motion";
import { pick } from "@/lib/helpers";

const SOCIALS = [
  ["facebook", FaFacebookF, "Facebook"],
  ["instagram", FaInstagram, "Instagram"],
  ["youtube", FaYoutube, "YouTube"],
  ["x", FaXTwitter, "X"],
  ["linkedin", FaLinkedinIn, "LinkedIn"],
  ["tiktok", FaTiktok, "TikTok"],
];

const COPYRIGHT_URL = "https://oneto-one.com";

const waLink =(v) => (/^https?:/.test(v) ? v : `https://wa.me/${String(v).replace(/\D/g, "")}`);

/** Standalone "send us a message" section with the contact form. */
export function MessageSection({ lang, t }) {
  return (
    <section id="message" aria-labelledby="contact-form-title" className="bg-sand px-[5%] py-16 sm:py-20">
      <div className="mx-auto flex max-w-[880px] flex-col gap-8">
        <Reveal className="flex flex-col items-center gap-3 text-center">
          <span aria-hidden="true" className="h-1.5 w-14 rounded-full bg-leaf" />
          <h2 id="contact-form-title" className="m-0 font-heading text-[clamp(24px,2.4vw,34px)] font-bold leading-[1.35] text-forest-deep">{t.form.title}</h2>
          <p className="m-0 max-w-[620px] text-[17px] text-soft">{t.form.intro}</p>
        </Reveal>
        <Reveal delay={0.1}>
          <ContactForm lang={lang} t={t} />
        </Reveal>
      </div>
    </section>
  );
}

/** "Need a variety or advice?" strip (as in the reference): text + email, phones, WhatsApp. */
export function ContactSection({ site, lang }) {
  const c = site.content.contact || {};
  const g = site.settings.general;
  const email = g.emails?.[0];
  return (
    <section id="contact" className="bg-leaf-dark px-[5%] py-10 text-ink-green sm:py-14">
      <Reveal className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-6">
        <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-1.5">
          <h2 className="m-0 font-heading text-[clamp(22px,2.2vw,30px)] font-bold leading-[1.4]">{pick(c.title, lang)}</h2>
          <p className="m-0 text-[17px]">{pick(c.text, lang)}</p>
          {(g.phones?.length > 0 || g.social?.whatsapp) && (
            <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-[17px] font-semibold tabular-nums">
              {(g.phones || []).map((p) => (
                <a key={p} href={`tel:${p.replace(/\s+/g, "")}`} className="no-underline hover:underline">
                  <bdi dir="ltr">{p}</bdi>
                </a>
              ))}
              {g.social?.whatsapp && (
                <a href={waLink(g.social.whatsapp)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-ink-green px-5 py-2 text-[15px] font-semibold text-white no-underline">
                  <FaWhatsapp aria-hidden="true" /> WhatsApp
                </a>
              )}
            </div>
          )}
        </div>
        {email && (
          <a href={`mailto:${email}`} dir="ltr" className="max-w-full rounded-full bg-white px-5 py-3 text-base sm:px-[26px] sm:text-[19px] font-semibold text-ink-green no-underline [overflow-wrap:anywhere]">
            {email}
          </a>
        )}
      </Reveal>
    </section>
  );
}

export function Footer({ site, lang, t }) {
  const g = site.settings.general;
  const c = site.content;
  const link = "no-underline hover:text-white";
  const copyright = pick(c.footer?.copyright, lang);
  return (
    <footer className="bg-forest-deep px-[5%] pb-7 pt-10 text-[#D5E2C6] sm:pt-14">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-11">
        <div className="flex flex-wrap justify-between gap-x-10 gap-y-9 sm:gap-x-16 sm:gap-y-10">
          <div className="flex flex-[1_1_min(280px,100%)] flex-col items-start gap-4">
            <div className="rounded-[18px] bg-[#FAF8F3] px-4 py-2.5 sm:px-[22px] sm:py-3">
              <Logo site={site} lang={lang} height={56} mobileHeight={40} />
            </div>
            <div className="font-heading text-lg font-bold text-white">{pick(c.footer?.tagline, lang)}</div>
            <div className="flex flex-wrap gap-2.5">
              {SOCIALS.filter(([k]) => g.social?.[k]).map(([k, Icon, label]) => (
                <a key={k} href={g.social[k]} target="_blank" rel="noopener noreferrer" aria-label={`${label} — ${pick(g.siteName, lang)}`} className="grid h-10 w-10 place-items-center rounded-full border-[1.5px] border-leaf text-leaf transition-colors hover:bg-leaf hover:text-ink-green">
                  <Icon aria-hidden="true" size={17} />
                </a>
              ))}
            </div>
          </div>

          <nav aria-label={t.footer.varieties} className="flex flex-[1_1_140px] flex-col gap-[7px] text-[15px]">
            <div className="mb-1.5 font-heading text-[17px] font-bold text-white">{t.footer.varieties}</div>
            {site.crops.map((cr) => (
              <CropLink key={cr._id} lang={lang} cropKey={cr.key} className={link}>
                {pick(cr.name, lang)}
              </CropLink>
            ))}
          </nav>

          <nav aria-label={t.footer.company} className="flex flex-[1_1_140px] flex-col gap-[7px] text-[15px]">
            <div className="mb-1.5 font-heading text-[17px] font-bold text-white">{t.footer.company}</div>
            <Link className={link} href={`/${lang}#mission`}>{t.nav.mission}</Link>
            <Link className={link} href={`/${lang}#partners`}>{t.nav.partners}</Link>
            <Link className={link} href={`/${lang}#branches`}>{t.nav.branches}</Link>
            <Link className={link} href={`/${lang}/blog`}>{t.nav.blog}</Link>
          </nav>

          <div className="flex min-w-0 flex-[1_1_min(220px,100%)] flex-col gap-[7px] text-[15px] [overflow-wrap:anywhere]">
            <div className="mb-1.5 font-heading text-[17px] font-bold text-white">{t.footer.contact}</div>
            {(g.emails || []).map((e) => (
              <a key={e} href={`mailto:${e}`} className={link}><bdi dir="ltr">{e}</bdi></a>
            ))}
            {(g.phones || []).map((p) => (
              <a key={p} href={`tel:${p.replace(/\s+/g, "")}`} className={`${link} tabular-nums`}><bdi dir="ltr">{p}</bdi></a>
            ))}
            {pick(g.address, lang) && <div className="mt-1">{pick(g.address, lang)}</div>}
          </div>
        </div>

        {/* bottom strip: centered copyright. Text from Dashboard → Home page → Footer; the link is fixed. */}
        {copyright && (
          <div className="border-t border-[#38562F] px-2 pt-[22px] sm:px-14 text-center text-[13.5px]">
            <a
              href={COPYRIGHT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="no-underline underline-offset-4 transition-colors hover:text-white hover:underline"
            >
              <span aria-hidden="true">© </span>
              {copyright}
            </a>
          </div>
        )}
      </div>
    </footer>
  );
}
