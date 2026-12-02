"use client";

import { motion } from "framer-motion";
import { FiBriefcase, FiCalendar, FiCheck, FiDroplet } from "react-icons/fi";
import Img from "./Img";
import { CropIcon } from "./cropIcons";
import { pick } from "@/lib/helpers";

/** Grid that VarietyCard is laid out in: equal-height cards, as many columns as fit. */
export const VARIETY_GRID = "grid grid-cols-[repeat(auto-fill,minmax(min(100%,290px),1fr))] gap-6";

function Spec({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 grid h-8 w-8 flex-none place-items-center rounded-full bg-white text-leaf-text shadow-[0_1px_2px_rgba(31,58,25,.08)]">
        <Icon size={15} aria-hidden="true" />
      </span>
      <div className="min-w-0 leading-[1.6]">
        <div className="text-[12px] font-semibold uppercase tracking-[0.06em] text-soft">{label}</div>
        <div className="text-[14px] text-forest-deep">{children}</div>
      </div>
    </div>
  );
}

/** One seed variety: photo header (crop + badge), producer, description, specs and trait chips. */
export default function VarietyCard({ v, crop, lang, t }) {
  const img = v.image || crop?.image;
  const name = pick(v.name, lang);
  const badge = pick(v.badge, lang);
  const note = pick(v.note, lang);
  const color = pick(v.color, lang);
  const season = pick(v.season, lang);
  const traits = (v.traits || []).map((tr) => pick(tr, lang)).filter(Boolean);

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      whileHover={{ y: -6 }}
      transition={{ duration: 0.35 }}
      className="group flex h-full flex-col overflow-hidden rounded-[24px] bg-white shadow-[0_1px_3px_rgba(31,58,25,.06),0_10px_28px_-14px_rgba(31,58,25,.22)] ring-1 ring-[#E6E2D8] transition-shadow duration-300 hover:shadow-[0_18px_40px_-16px_rgba(31,58,25,.35)]"
    >
      <div className="relative h-[200px] overflow-hidden bg-forest">
        <Img media={img} lang={lang} alt="" sizes="(min-width:1024px) 420px, (min-width:640px) 50vw, 100vw" className="transition-transform duration-700 group-hover:scale-[1.07]" />
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(16,38,12,0)_45%,rgba(16,38,12,.55)_100%)]" />
        {crop && (
          <span className="absolute start-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full bg-white/95 py-1 pe-3 ps-1.5 text-[13px] font-semibold text-forest-deep shadow-sm">
            <CropIcon badge={crop.badge} size={20} />
            {pick(crop.name, lang)}
          </span>
        )}
        {badge && <span className="absolute end-3.5 top-3.5 rounded-full bg-leaf px-3 py-1 text-[12.5px] font-bold text-ink-green shadow-sm">{badge}</span>}
        <h3 className="absolute inset-x-5 bottom-3.5 m-0 font-heading text-[23px] font-bold leading-[1.3] text-white [text-shadow:0_1px_8px_rgba(0,0,0,.35)]">{name}</h3>
      </div>

      <div className="flex flex-1 flex-col gap-4 px-5 pb-5 pt-4">
        {v.company && (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] text-body-muted">
            <FiBriefcase size={15} aria-hidden="true" className="text-leaf-text" />
            <span>{t.variety.producer}:</span>
            <span dir="ltr" className="font-semibold text-forest-deep">{v.company}</span>
            {note && <span className="rounded-full bg-pale px-2.5 py-0.5 text-[12px] font-semibold text-forest">{note}</span>}
          </div>
        )}

        {pick(v.desc, lang) && <p className="m-0 text-[14.5px] leading-[1.85] text-[#2F382A]">{pick(v.desc, lang)}</p>}

        {(color || season) && (
          <div className="flex flex-col gap-3 rounded-[18px] bg-[#F4F2EC] p-3.5">
            {color && <Spec icon={FiDroplet} label={t.variety.color}>{color}</Spec>}
            {season && <Spec icon={FiCalendar} label={t.variety.seasons}>{season}</Spec>}
          </div>
        )}

        {traits.length > 0 && (
          <ul className="m-0 mt-auto flex list-none flex-wrap gap-2 p-0" aria-label={t.variety.traits}>
            {traits.map((tr, i) => (
              <li key={i} className="inline-flex items-center gap-1.5 rounded-full bg-pale px-3 py-1 text-[12.5px] font-semibold text-forest">
                <FiCheck size={13} aria-hidden="true" className="text-leaf-text" />
                {tr}
              </li>
            ))}
          </ul>
        )}
      </div>
    </motion.article>
  );
}
