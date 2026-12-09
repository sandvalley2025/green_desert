"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { FiArrowRight } from "react-icons/fi";
import Img from "./Img";
import { CropIcon } from "./cropIcons";
import VarietyCard, { VARIETY_GRID } from "./VarietyCard";
import { PanelSlide } from "./motion";
import { pick, tpl } from "@/lib/helpers";

function CropCard({ crop, on, lang, t, content, onPick, onHover }) {
  const name = pick(crop.name, lang);
  const ref = useRef(null);
  const prevOn = useRef(on);
  // wherever the strip overflows: scroll the strip (never the page) so the opened card is fully in view
  useEffect(() => {
    const opened = on && !prevOn.current;
    prevOn.current = on;
    const el = ref.current, strip = el?.parentElement;
    if (!opened || !strip) return;
    const c = el.getBoundingClientRect(), r = strip.getBoundingClientRect();
    const dx = c.left < r.left ? c.left - r.left : c.right > r.right ? c.right - r.right : 0;
    if (dx) strip.scrollBy({ left: dx, behavior: "smooth" });
  }, [on]);
  return (
    <div
      ref={ref}
      className={`relative h-[580px] cursor-pointer overflow-hidden rounded-[26px] bg-forest transition-[flex-grow] duration-[350ms] ease-in-out ${on ? "min-w-full sm:min-w-[420px]" : "min-w-[132px] sm:min-w-[150px]"}`}
      style={{ flex: `${on ? 3.4 : 1} 1 0` }}
      onPointerEnter={(e) => e.pointerType === "mouse" && onHover()}
    >
      <Img media={crop.image} lang={lang} alt="" sizes="(min-width:1024px) 40vw, 420px" />
      <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0)_55%,rgba(0,0,0,.55)_100%)]" />
      <button type="button" onClick={onPick} aria-pressed={on} aria-label={tpl(t.crops.show, { name })} className="absolute inset-0 h-full w-full cursor-pointer border-0 bg-transparent" />
      <div aria-hidden="true" className="absolute end-[22px] top-[22px] grid h-[54px] w-[54px] place-items-center rounded-[13px] bg-white">
        <CropIcon badge={crop.badge} />
      </div>
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-[26px] px-2 text-center font-heading text-[17px] font-bold leading-[1.45] text-white [overflow-wrap:anywhere] sm:bottom-[30px] sm:px-3 sm:text-[22px] ${on ? "max-sm:hidden" : ""}`}
        style={{ insetInlineStart: on ? "48%" : 0, insetInlineEnd: 0, transition: "inset-inline-start .35s ease" }}
      >
        {name}
      </div>
      <AnimatePresence>
        {on && (
          <PanelSlide className="absolute bottom-0 start-0 top-0 flex w-[78%] flex-col justify-end gap-3 overflow-y-auto bg-sage px-5 py-7 text-forest-deep sm:w-[48%] sm:gap-4 sm:px-7 sm:py-9">
            <div className="font-heading text-[24px] font-bold leading-[1.4] sm:text-[28px] sm:leading-[1.3]">{name}</div>
            <p className="m-0 text-[15px] leading-[1.85] sm:text-base">{pick(crop.desc, lang)}</p>
            <a
              href="#varieties-list"
              className="self-start rounded-full border-2 border-forest-deep px-6 py-2 text-[15px] font-semibold no-underline"
              onClick={onPick}
            >
              {pick(content.crops?.moreButton, lang)}
            </a>
          </PanelSlide>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function CropsVarieties({ crops, varieties, content, lang, t }) {
  const [picked, setActive] = useState(crops[0]?.key);

  // footer crop links dispatch this event
  useEffect(() => {
    const on = (e) => { if (typeof e.detail === "string") setActive(e.detail); };
    window.addEventListener("gd:crop", on);
    return () => window.removeEventListener("gd:crop", on);
  }, []);

  const cropByKey = useMemo(() => Object.fromEntries(crops.map((c) => [c.key, c])), [crops]);
  const active = cropByKey[picked] ? picked : crops[0]?.key;
  const shown = varieties.filter((v) => v.crop?.key === active);
  const title = tpl(t.variety.listTitle, { name: pick(cropByKey[active]?.name, lang) });
  const allHref = `/${lang}/varieties`;

  return (
    <>
      <section id="crops" className="px-[4%] pb-12 pt-14 sm:pb-16 sm:pt-[88px]">
        <div className="mx-auto flex max-w-[1500px] flex-col items-center gap-9">
          <div className="no-scrollbar flex w-full gap-4 overflow-x-auto px-0.5 py-1">
            {crops.map((c) => (
              <CropCard key={c._id} crop={c} on={active === c.key} lang={lang} t={t} content={content} onPick={() => setActive(c.key)} onHover={() => active !== c.key && setActive(c.key)} />
            ))}
          </div>
          <Link href={allHref} className="gd-btn rounded-full border-2 border-leaf bg-transparent px-12 py-[13px] text-base font-bold text-leaf-text no-underline">
            {pick(content.crops?.allButton, lang)}
          </Link>
        </div>
      </section>

      <section id="varieties-list" className="bg-white px-[5%] pb-14 pt-12 sm:pb-[84px] sm:pt-16">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-[26px]">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <h2 className="m-0 font-heading text-[clamp(24px,2.4vw,33px)] font-bold leading-[1.4]">{title}</h2>
            <Link href={allHref} className="inline-flex items-center gap-2 text-[15px] font-bold text-leaf-text no-underline hover:underline">
              {pick(content.crops?.allButton, lang)}
              <FiArrowRight aria-hidden="true" className="rtl:-scale-x-100" />
            </Link>
          </div>
          <motion.div layout className={VARIETY_GRID}>
            <AnimatePresence mode="popLayout">
              {shown.map((v) => (
                <VarietyCard key={v._id} v={v} crop={cropByKey[v.crop?.key]} lang={lang} t={t} />
              ))}
            </AnimatePresence>
          </motion.div>
        </div>
      </section>
    </>
  );
}
