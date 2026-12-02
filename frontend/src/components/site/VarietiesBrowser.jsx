"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CropIcon } from "./cropIcons";
import VarietyCard, { VARIETY_GRID } from "./VarietyCard";
import { pick, tpl } from "@/lib/helpers";

const ALL = "all";

/** Varieties page body: crop filter chips + the variety cards. `?crop=<key>` preselects a crop. */
export default function VarietiesBrowser({ crops, varieties, lang, t, allLabel }) {
  const [active, setActive] = useState(ALL);

  // read ?crop= after hydration (keeps the page prerenderable: no useSearchParams in the shell)
  useEffect(() => {
    const key = new URLSearchParams(window.location.search).get("crop");
    if (key && crops.some((c) => c.key === key)) setActive(key);
  }, [crops]);

  const select = (key) => {
    setActive(key);
    const url = new URL(window.location.href);
    if (key === ALL) url.searchParams.delete("crop");
    else url.searchParams.set("crop", key);
    window.history.replaceState(window.history.state, "", url);
  };

  const cropByKey = useMemo(() => Object.fromEntries(crops.map((c) => [c.key, c])), [crops]);
  const counts = useMemo(() => {
    const n = {};
    for (const v of varieties) n[v.crop?.key] = (n[v.crop?.key] || 0) + 1;
    return n;
  }, [varieties]);
  const shown = active === ALL ? varieties : varieties.filter((v) => v.crop?.key === active);

  const chips = [{ key: ALL, label: allLabel, count: varieties.length }, ...crops.map((c) => ({ key: c.key, label: pick(c.name, lang), count: counts[c.key] || 0, badge: c.badge }))];

  return (
    <div className="flex flex-col gap-8">
      <div role="group" aria-label={t.variety.filterLabel} className="flex flex-wrap gap-2.5">
        {chips.map((c) => {
          const on = active === c.key;
          return (
            <button
              key={c.key}
              type="button"
              aria-pressed={on}
              onClick={() => select(c.key)}
              className={`relative inline-flex cursor-pointer items-center gap-2 rounded-full border-2 py-2 pe-4 text-[15px] font-semibold transition-colors ${c.badge ? "ps-2" : "ps-4"} ${
                on ? "border-forest bg-forest text-white" : "border-line bg-white text-forest-deep hover:border-leaf"
              }`}
            >
              {c.badge && (
                <span className={`grid h-7 w-7 place-items-center rounded-full ${on ? "bg-white" : "bg-mist"}`}>
                  <CropIcon badge={c.badge} size={18} />
                </span>
              )}
              {c.label}
              <span className={`rounded-full px-2 py-px text-[12px] font-bold tabular-nums ${on ? "bg-white/20 text-white" : "bg-pale text-forest"}`}>{c.count}</span>
            </button>
          );
        })}
      </div>

      <p className="m-0 text-[14px] text-soft" aria-live="polite">
        {tpl(t.variety.count, { n: shown.length })}
      </p>

      <motion.div layout className={VARIETY_GRID}>
        <AnimatePresence mode="popLayout">
          {shown.map((v) => (
            <VarietyCard key={v._id} v={v} crop={cropByKey[v.crop?.key]} lang={lang} t={t} />
          ))}
        </AnimatePresence>
      </motion.div>

      {shown.length === 0 && <p className="py-10 text-center text-soft">{t.variety.empty}</p>}
    </div>
  );
}
