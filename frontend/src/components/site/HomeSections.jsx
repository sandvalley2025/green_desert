import Img from "./Img";
import { HeroHeader } from "./Header";
import { HeroTitle, KenBurns, Lift, Reveal, StatCounter } from "./motion";
import { FiExternalLink } from "react-icons/fi";
import { pick, tpl } from "@/lib/helpers";

/* ------------------------------------------------------------------ hero */
export function Hero({ site, lang, t }) {
  const c = site.content;
  return (
    <section id="top" className="px-3 pt-3 sm:px-4 sm:pt-4">
      <div className="relative flex min-h-[500px] flex-col overflow-hidden rounded-[22px] bg-[#2F5A22] sm:rounded-[28px] sm:min-h-[640px]">
        <KenBurns className="absolute inset-0">
          <Img media={c.hero?.image} lang={lang} alt="" priority sizes="100vw" pos="center 70%" />
        </KenBurns>
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(14,38,12,.62)_0%,rgba(14,38,12,.5)_50%,rgba(14,38,12,.62)_100%)]" />
        <HeroHeader site={site} lang={lang} t={t} />
        <div className="relative flex flex-1 items-center justify-center px-5 pb-14 pt-10 text-center sm:px-8 sm:pb-[88px]">
          <HeroTitle className="m-0 max-w-[13em] text-balance font-heading text-[clamp(25px,8vw,34px)] font-extrabold leading-[1.65] sm:text-[clamp(34px,5vw,70px)] sm:leading-[1.55] text-white">
            {pick(c.hero?.title, lang)}
          </HeroTitle>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------- intro + stats */
export function IntroStats({ site, lang }) {
  const c = site.content;
  return (
    <section className="mx-auto flex max-w-[1500px] flex-wrap items-center gap-10 px-[6%] py-14 sm:gap-14 sm:py-[88px]">
      <Reveal className="flex min-w-0 flex-[1_1_440px] flex-col gap-[22px]">
        <h2 className="m-0 text-balance font-heading text-[clamp(23px,2.5vw,34px)] font-bold leading-[1.55]">{pick(c.intro?.heading, lang)}</h2>
        <p className="m-0 max-w-[32em] text-[17px]">{pick(c.intro?.text, lang)}</p>
      </Reveal>
      <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-3.5">
        <div className="grid grid-cols-2 gap-x-5 gap-y-7 sm:gap-x-10 sm:gap-y-9">
          {(c.stats || []).map((s, i) => (
            <Reveal key={i} delay={i * 0.08} className="flex flex-col gap-0.5 border-t-2 border-leaf pt-[18px]">
              <StatCounter
                value={s.value}
                sinceYear={s.sinceYear}
                suffix={s.suffix}
                className="text-start font-heading text-[clamp(40px,12vw,56px)] sm:text-[clamp(56px,7vw,100px)] font-extrabold leading-[1.05] tabular-nums text-leaf-text"
              />
              <div className="text-[15px] font-semibold leading-[1.6] text-forest-deep sm:text-[17px]">{pick(s.label, lang)}</div>
            </Reveal>
          ))}
        </div>
        {pick(c.intro?.statsNote, lang) && <div className="text-[12.5px] text-soft">{pick(c.intro.statsNote, lang)}</div>}
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------- mission */
const Triangle = () => (
  <svg aria-hidden="true" width="14" height="24" viewBox="0 0 16 24" className="mt-[26px] hidden flex-none sm:block ltr:-scale-x-100">
    <path d="M16 0 L0 12 L16 24Z" fill="#84B547" />
  </svg>
);

function MissionItem({ item, lang }) {
  return (
    <Lift className="flex min-w-0 flex-[1_1_0] flex-row items-center gap-4 text-start sm:flex-col sm:text-center">
      <div className="flex w-[104px] flex-none items-center justify-center gap-1.5 sm:w-auto sm:gap-3">
        {(item.icons || []).map((i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={`/icons/${i}.png`} alt="" loading="lazy" className="block h-12 w-auto max-w-full sm:h-[72px]" />
        ))}
      </div>
      <span className="min-w-0 font-heading text-base font-medium leading-[1.7] sm:max-w-[9em] sm:leading-[1.6]">{pick(item.label, lang)}</span>
    </Lift>
  );
}

export function Mission({ site, lang }) {
  const m = site.content.mission || {};
  return (
    <section id="mission" className="relative overflow-hidden bg-forest px-[5%] pb-16 pt-14 text-white sm:pb-24 sm:pt-[88px]">
      <Img media={m.background} lang={lang} alt="" sizes="100vw" />
      <div aria-hidden="true" className="absolute inset-0 bg-[rgba(32,70,24,.86)]" />
      <div className="relative mx-auto flex max-w-[1400px] flex-col items-center gap-[22px]">
        <Reveal as="h2" className="m-0 text-center font-heading text-[clamp(28px,3.4vw,46px)] font-bold leading-[1.3]">
          {pick(m.title, lang)}
        </Reveal>
        <Reveal as="p" delay={0.08} className="m-0 max-w-[36em] text-balance text-center font-heading text-[clamp(16px,1.7vw,22px)] font-medium leading-[1.75]">
          {pick(m.text, lang)}
        </Reveal>
        <div className="mt-6 flex w-full flex-wrap gap-x-8 gap-y-10 sm:mt-9 sm:gap-y-[52px]">
          {(m.groups || []).map((g, gi) => (
            <Reveal key={gi} delay={gi * 0.12} className="flex min-w-0 flex-[1_1_min(480px,100%)] flex-col gap-6 sm:gap-[38px]">
              <div className="rounded-full bg-leaf px-5 py-3 text-center leading-[1.5] sm:px-6 sm:py-3.5 font-heading text-[clamp(16px,1.5vw,20px)] font-bold text-white">{pick(g.title, lang)}</div>
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between sm:gap-2">
                {(g.items || []).flatMap((it, i, arr) => [<MissionItem key={`i${i}`} item={it} lang={lang} />, i < arr.length - 1 ? <Triangle key={`t${i}`} /> : null])}
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- partners */
export function Partners({ site, lang, t }) {
  const p = site.content.partners || {};
  if (!site.partners?.length) return null;
  return (
    <section id="partners" className="px-[5%] py-14 sm:py-[88px]">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-7">
        <Reveal className="flex flex-col gap-2">
          <h2 className="m-0 font-heading text-[clamp(24px,2.4vw,33px)] font-bold leading-[1.4]">{pick(p.title, lang)}</h2>
          <p className="m-0 max-w-[38em] text-[17px]">{pick(p.text, lang)}</p>
        </Reveal>
        <div className="flex flex-wrap gap-5">
          {site.partners.map((x) => {
            // logo box: admin-set height (capped), the image is contained in it — never cropped or stretched
            const logo = (
              <span className="relative block w-full" style={{ height: Math.min(x.logoHeight || 120, 160) }}>
                <Img media={x.logo} lang={lang} alt={x.url ? "" : x.name} sizes="400px" style={{ objectFit: "contain", backgroundImage: "none" }} />
              </span>
            );
            const card = "relative flex h-[180px] min-w-0 flex-[1_1_min(300px,100%)] items-center justify-center rounded-[22px] bg-white p-6 sm:h-[230px] sm:p-9";
            return x.url ? (
              <Lift
                key={x._id}
                as="a"
                href={x.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={tpl(t.partners.visit, { name: x.name })}
                title={tpl(t.partners.visit, { name: x.name })}
                className={`group ${card} no-underline outline-offset-4`}
              >
                {logo}
                <FiExternalLink aria-hidden="true" size={18} className="absolute end-5 top-5 text-soft opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
              </Lift>
            ) : (
              <Lift key={x._id} className={card}>
                {logo}
              </Lift>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- branches */
export function Branches({ site, lang }) {
  const b = site.content.branches || {};
  if (!site.branches?.length) return null;
  return (
    <section id="branches" className="px-[5%] pb-14 pt-4 sm:pb-[90px]">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-7">
        <h2 className="m-0 font-heading text-[clamp(24px,2.4vw,33px)] font-bold leading-[1.4]">{pick(b.title, lang)}</h2>
        <div className="flex flex-wrap gap-x-10">
          {site.branches.map((br, i) => (
            <Reveal key={br._id} delay={i * 0.08} className="flex min-w-0 flex-[1_1_min(300px,100%)] flex-col gap-[5px] border-t-2 border-leaf pb-8 pt-[26px]">
              <div className="flex flex-wrap items-center gap-3">
                <div className="font-heading text-[22px] font-bold text-leaf-text">{pick(br.city, lang)}</div>
                {br.main && <div className="rounded-full bg-leaf px-3 py-0.5 text-[12.5px] font-semibold text-[#14300F]">{pick(b.mainLabel, lang)}</div>}
              </div>
              <div className="text-base">{pick(br.address, lang)}</div>
              {(br.phones || []).map((ph) => (
                <div key={ph} className="text-lg font-semibold tabular-nums">
                  <a href={`tel:${ph.replace(/\s+/g, "")}`}>
                    <bdi dir="ltr">{ph}</bdi>
                  </a>
                </div>
              ))}
              {br.mapUrl && (
                <a href={br.mapUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-leaf-text underline-offset-4 hover:underline">
                  {lang === "ar" ? "عرض على الخريطة" : "View on map"}
                </a>
              )}
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
