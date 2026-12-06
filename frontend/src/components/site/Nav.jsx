"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { FiMenu, FiX, FiGlobe } from "react-icons/fi";
import { LANG_SWITCH_FLAG } from "./ScrollTop";

/** Language switch: same page in the other language, remembers the choice in a cookie. */
export function LangSwitcher({ lang, label, text, className = "" }) {
  const pathname = usePathname() || `/${lang}`;
  const other = lang === "ar" ? "en" : "ar";
  const target = pathname.replace(/^\/(en|ar)(?=\/|$)/, `/${other}`);
  return (
    <Link
      href={target}
      hrefLang={other}
      lang={other}
      aria-label={label}
      scroll={false} /* ScrollTop sends the page to the very top once the new language has rendered */
      onClick={() => {
        document.cookie = `NEXT_LOCALE=${other}; path=/; max-age=31536000; samesite=lax`;
        sessionStorage.setItem(LANG_SWITCH_FLAG, "1");
      }}
      className={`inline-flex items-center gap-1.5 rounded-full border-2 border-current px-3.5 py-1 text-[14px] font-semibold transition-colors hover:bg-leaf hover:text-white hover:border-leaf ${className}`}
    >
      <FiGlobe aria-hidden="true" size={15} />
      {text}
    </Link>
  );
}

/**
 * Main nav. >= md: inline links. < md: a menu button that opens a panel.
 * `tone` = "light" (white text over the hero image) | "dark" (green text on white bar)
 */
export function NavLinks({ items, menuLabel, closeLabel, navLabel, tone = "light", lang, langLabel, langText }) {
  // the menu is "open for this path": navigating anywhere closes it without an effect
  const pathname = usePathname();
  const [openAt, setOpenAt] = useState(null);
  const open = openAt === pathname;
  const setOpen = (fn) => setOpenAt((cur) => (fn(cur === pathname) ? pathname : null));

  const color = tone === "light" ? "text-white" : "text-forest-deep";
  return (
    <>
      <nav aria-label={navLabel} className={`hidden flex-wrap items-center gap-x-9 gap-y-1 font-semibold md:flex ${tone === "light" ? "text-base" : "text-[15px]"} ${color}`}>
        {items.map((n) => (
          <Link key={n.href} href={n.href} className="gd-nav py-1.5">
            {n.label}
          </Link>
        ))}
        <LangSwitcher lang={lang} label={langLabel} text={langText} />
      </nav>

      <div className={`md:hidden ${color}`}>
        <button
          type="button"
          aria-expanded={open}
          aria-label={open ? closeLabel : menuLabel}
          onClick={() => setOpen((o) => !o)}
          className="grid h-10 w-10 place-items-center rounded-full border-2 border-current sm:h-11 sm:w-11"
        >
          {open ? <FiX size={22} /> : <FiMenu size={22} />}
        </button>
        <AnimatePresence>
          {open && (
            <motion.nav
              aria-label={navLabel}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="absolute inset-x-3 top-[calc(100%+8px)] z-30 max-h-[calc(100svh-96px)] overflow-y-auto flex flex-col gap-1 rounded-3xl bg-cream p-5 text-[17px] font-semibold text-forest-deep shadow-xl"
            >
              {items.map((n) => (
                <Link key={n.href} href={n.href} className="rounded-xl px-3 py-2.5 hover:bg-pale">
                  {n.label}
                </Link>
              ))}
              <div className="px-3 pt-2">
                <LangSwitcher lang={lang} label={langLabel} text={langText} className="text-forest-deep" />
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}

/** Footer crop link: tells the varieties browser which crop to show, then goes to it. */
export function CropLink({ lang, cropKey, children, className }) {
  return (
    <Link
      href={`/${lang}#crops`}
      className={className}
      onClick={() => window.dispatchEvent(new CustomEvent("gd:crop", { detail: cropKey }))}
    >
      {children}
    </Link>
  );
}
