"use client";

import { useRef } from "react";
import Link from "next/link";
import Img from "./Img";
import { Reveal } from "./motion";
import { pick, fmtDate } from "@/lib/helpers";

export function TagChip({ children, bg = "#84B547", fg = "#10260C", className = "" }) {
  return (
    <span className={`self-start rounded-full px-3 py-0.5 text-[12.5px] font-semibold ${className}`} style={{ background: bg, color: fg }}>
      {children}
    </span>
  );
}

function Arrow({ dir }) {
  // leaf-shaped button; chevron mirrored for RTL/LTR via the scale on the svg
  return (
    <svg width="48" height="60" viewBox="0 0 46 58" aria-hidden="true" className="ltr:-scale-x-100">
      {dir === "prev" ? (
        <>
          <path d="M44 2 C14 2 2 20 2 54 C32 54 44 36 44 2Z" fill="#6FA533" />
          <path d="M19 22 L28 30 L19 38" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <path d="M2 2 C32 2 44 20 44 54 C14 54 2 36 2 2Z" fill="#6FA533" />
          <path d="M27 22 L18 30 L27 38" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
}

export function NewsCarousel({ articles, lang, t, title, allButton }) {
  const ref = useRef(null);
  const rtl = lang === "ar";
  // Later items sit to the left in RTL and to the right in LTR.
  const scroll = (step) => ref.current?.scrollBy({ left: step * 404 * (rtl ? -1 : 1), behavior: "smooth" });

  return (
    <section className="overflow-hidden bg-sand pb-[72px] pt-20">
      <div className="mx-auto flex max-w-[1500px] flex-col gap-9 px-[5%]">
        <div className="flex items-center justify-between gap-4">
          <h2 className="m-0 font-heading text-[clamp(25px,2.8vw,38px)] font-bold leading-[1.35]">{title}</h2>
          <div className="flex flex-none gap-1">
            <button type="button" onClick={() => scroll(-1)} aria-label={t.news.prev} className="cursor-pointer border-0 bg-transparent p-0 leading-[0]">
              <Arrow dir="prev" />
            </button>
            <button type="button" onClick={() => scroll(1)} aria-label={t.news.next} className="cursor-pointer border-0 bg-transparent p-0 leading-[0]">
              <Arrow dir="next" />
            </button>
          </div>
        </div>
        <div ref={ref} className="no-scrollbar -mx-1 flex snap-x snap-mandatory gap-6 overflow-x-auto px-1 pb-1">
          {articles.map((a) => (
            <Link
              key={a._id}
              href={`/${lang}/blog/${a.slug}`}
              className="group relative h-[480px] w-[380px] max-w-[80vw] flex-none snap-start overflow-hidden rounded-[26px] bg-forest text-white no-underline"
            >
              <Img media={a.cover} lang={lang} alt="" sizes="380px" pos={a.coverPos} className="transition-transform duration-700 group-hover:scale-[1.07]" />
              <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0)_35%,rgba(0,0,0,.72)_100%)]" />
              <span className="absolute inset-x-[26px] bottom-7 flex flex-col gap-2">
                <TagChip>{pick(a.tag, lang)}</TagChip>
                <span className="font-heading text-xl font-bold leading-[1.5]">{pick(a.title, lang)}</span>
                <span className="text-[13.5px] opacity-90">{fmtDate(a.publishedAt, lang)}</span>
              </span>
            </Link>
          ))}
        </div>
        <Reveal className="flex flex-col items-center gap-3">
          <Link href={`/${lang}/blog`} className="gd-btn rounded-full border-2 border-leaf px-12 py-[13px] text-base font-bold text-leaf-text no-underline">
            {allButton}
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
