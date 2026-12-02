import Link from "next/link";
import Img from "./Img";
import { Lift, Reveal } from "./motion";
import { TagChip } from "./News";
import { fmtDate, pick, tpl } from "@/lib/helpers";

export function PostCard({ a, lang, t, imgH }) {
  const big = imgH > 200;
  return (
    <Lift className="flex min-w-[260px] max-w-[420px] flex-[1_1_300px]">
      <Link href={`/${lang}/blog/${a.slug}`} className="group flex w-full flex-col overflow-hidden rounded-[22px] bg-white text-inherit no-underline">
        <div className="relative bg-forest" style={{ height: imgH }}>
          <Img media={a.cover} lang={lang} alt="" sizes="(min-width:640px) 420px, 100vw" pos={a.coverPos} className="transition-transform duration-700 group-hover:scale-[1.07]" />
        </div>
        <div className="flex flex-col gap-[9px] px-[22px] pb-[22px] pt-[18px]">
          <TagChip bg="#E4EED2" fg="#2D5A22">{pick(a.tag, lang)}</TagChip>
          <div className="font-heading text-lg font-bold leading-[1.55] text-forest-deep">{pick(a.title, lang)}</div>
          {big && <p className="m-0 text-sm leading-[1.85] text-body-muted">{pick(a.excerpt, lang)}</p>}
          <div className="flex flex-wrap gap-x-[18px] gap-y-1 text-[13px] text-soft">
            <span>{fmtDate(a.publishedAt, lang)}</span>
            {big && <span>{tpl(t.article.readMinutes, { n: a.readMinutes })}</span>}
          </div>
        </div>
      </Link>
    </Lift>
  );
}

export function BlogIndex({ site, articles, lang, t }) {
  const [featured, ...rest] = articles;
  const b = site.content.blog || {};
  return (
    <div>
      <section className="px-[5%] pb-10 pt-14">
        <div className="mx-auto flex max-w-[1300px] flex-col gap-3">
          <h1 className="m-0 font-heading text-[clamp(28px,3.4vw,46px)] font-extrabold leading-[1.35] text-forest-deep">{pick(b.title, lang)}</h1>
          <p className="m-0 max-w-[36em] text-[17px] text-body-muted">{pick(b.text, lang)}</p>
        </div>
      </section>

      {!featured && <p className="px-[5%] pb-24 text-center text-soft">{t.article.empty}</p>}

      {featured && (
        <section className="px-[5%] pb-6">
          <Reveal className="mx-auto max-w-[1300px]">
            <Link href={`/${lang}/blog/${featured.slug}`} className="group flex flex-wrap overflow-hidden rounded-[28px] bg-white text-inherit no-underline">
              <div className="relative min-h-[320px] flex-[1_1_520px] bg-forest">
                <Img media={featured.cover} lang={lang} alt="" priority sizes="(min-width:1024px) 55vw, 100vw" pos={featured.coverPos} className="transition-transform duration-700 group-hover:scale-[1.04]" />
              </div>
              <div className="flex flex-[1_1_420px] flex-col justify-center gap-3.5 p-8 sm:p-10">
                <TagChip bg="#E4EED2" fg="#2D5A22">{pick(featured.tag, lang)}</TagChip>
                <h2 className="m-0 font-heading text-[clamp(22px,2.2vw,30px)] font-bold leading-[1.5] text-forest-deep">{pick(featured.title, lang)}</h2>
                <p className="m-0 text-base text-body-muted">{pick(featured.excerpt, lang)}</p>
                <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-[13.5px] text-soft">
                  <span>{fmtDate(featured.publishedAt, lang)}</span>
                  <span>{tpl(t.article.readMinutes, { n: featured.readMinutes })}</span>
                </div>
              </div>
            </Link>
          </Reveal>
        </section>
      )}

      {rest.length > 0 && (
        <section className="px-[5%] pb-[88px] pt-3">
          <div className="mx-auto flex max-w-[1300px] flex-wrap gap-6">
            {rest.map((a) => (
              <PostCard key={a._id} a={a} lang={lang} t={t} imgH={210} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ article body */
function Block({ b, lang, t }) {
  const text = pick(b.text, lang);
  const cap = pick(b.caption, lang);
  switch (b.type) {
    case "h":
      return <h2 className="m-0 mt-3.5 font-heading text-[clamp(20px,2vw,26px)] font-bold leading-[1.5] text-forest-deep">{text}</h2>;
    case "p":
      return <p className="m-0 text-[17px] leading-[2.05] text-[#2A3225]">{text}</p>;
    case "li":
      return (
        <div className="flex items-start gap-3 text-[17px] leading-[1.95] text-[#2A3225]">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" className="mt-2 flex-none ltr:-scale-x-100">
            <path d="M16 2 C6 2 2 7 2 16 C11 16 16 11 16 2Z" fill="#84B547" />
          </svg>
          <span>{text}</span>
        </div>
      );
    case "img":
      return b.image ? (
        <figure className="m-0 my-2 flex flex-col gap-2.5">
          <div className="relative h-[clamp(220px,34vw,400px)] overflow-hidden rounded-[20px] bg-forest">
            <Img media={b.image} lang={lang} alt={cap} sizes="(min-width:1024px) 760px, 100vw" />
          </div>
          {cap && <figcaption className="text-center text-[13.5px] text-soft">{cap}</figcaption>}
        </figure>
      ) : null;
    case "gal":
      return (
        <figure className="m-0 my-2 flex flex-col gap-2.5">
          <div className="flex flex-wrap gap-3.5">
            {(b.images || []).map((m) => (
              <div key={m._id} className="relative h-[260px] flex-[1_1_280px] overflow-hidden rounded-[20px] bg-forest">
                <Img media={m} lang={lang} sizes="(min-width:640px) 370px, 100vw" />
              </div>
            ))}
          </div>
          {cap && <figcaption className="text-center text-[13.5px] text-soft">{cap}</figcaption>}
        </figure>
      );
    case "tip":
      return (
        <aside className="mt-2.5 flex items-start gap-4 rounded-[20px] bg-pale p-[22px_24px] text-forest-deep">
          <svg aria-hidden="true" width="30" height="30" viewBox="0 0 18 18" className="mt-0.5 flex-none ltr:-scale-x-100">
            <path d="M16 2 C6 2 2 7 2 16 C11 16 16 11 16 2Z" fill="#6FA533" />
          </svg>
          <div className="flex flex-col gap-1">
            <div className="font-heading text-base font-bold">{t.article.tip}</div>
            <div className="text-[15.5px] leading-[1.95]">{text}</div>
          </div>
        </aside>
      );
    default:
      return null;
  }
}

export function ArticleView({ site, article: a, related, lang, t }) {
  return (
    <div>
      <article className="px-[5%] pb-[72px] pt-10">
        <div className="mx-auto flex max-w-[1100px] flex-col gap-7">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-sm text-soft">
            <Link href={`/${lang}`} className="no-underline hover:underline">{t.article.home}</Link>
            <span aria-hidden="true">/</span>
            <Link href={`/${lang}/blog`} className="no-underline hover:underline">{t.article.blog}</Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-forest-deep">{pick(a.tag, lang)}</span>
          </nav>

          <header className="flex max-w-[820px] flex-col gap-4">
            <TagChip className="!text-[13px]">{pick(a.tag, lang)}</TagChip>
            <h1 className="m-0 text-balance font-heading text-[clamp(26px,3.3vw,44px)] font-extrabold leading-[1.45] text-forest-deep">{pick(a.title, lang)}</h1>
            <div className="flex flex-wrap gap-x-7 gap-y-1.5 text-sm text-[#5A6650]">
              <span>{t.article.published}: {fmtDate(a.publishedAt, lang)}</span>
              <span>{t.article.readingTime}: {tpl(t.article.readMinutes, { n: a.readMinutes })}</span>
              <span>{t.article.by}: {t.article.team}</span>
            </div>
          </header>

          <figure className="m-0">
            <div className="relative h-[clamp(240px,42vw,500px)] overflow-hidden rounded-[26px] bg-forest">
              <Img media={a.cover} lang={lang} alt={pick(a.title, lang)} priority sizes="(min-width:1100px) 1100px, 100vw" pos={a.coverPos} />
            </div>
          </figure>

          <div className="mx-auto flex w-full max-w-[760px] flex-col gap-[22px]">
            {pick(a.intro, lang) && <p className="m-0 text-[19px] font-medium leading-[2] text-forest-deep">{pick(a.intro, lang)}</p>}
            {(a.blocks || []).map((b, i) => (
              <Block key={i} b={b} lang={lang} t={t} />
            ))}
          </div>

          <div className="mx-auto mt-2 w-full max-w-[760px] border-t border-[#DDD9CE] pt-6">
            <Link href={`/${lang}/blog`} className="gd-btn inline-block rounded-full border-2 border-leaf px-7 py-2.5 text-[15px] font-bold text-leaf-text no-underline">
              {t.article.back}
            </Link>
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <section className="bg-sand px-[5%] pb-20 pt-16">
          <div className="mx-auto flex max-w-[1300px] flex-col gap-7">
            <h2 className="m-0 font-heading text-[clamp(22px,2.2vw,30px)] font-bold text-forest-deep">{t.article.related}</h2>
            <div className="flex flex-wrap gap-6">
              {related.map((r) => (
                <PostCard key={r._id} a={r} lang={lang} t={t} imgH={190} />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
