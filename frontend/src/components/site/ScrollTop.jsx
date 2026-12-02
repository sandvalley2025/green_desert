"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { FiArrowUp } from "react-icons/fi";

/** Set by the language switch just before it navigates; read here after the new language renders. */
export const LANG_SWITCH_FLAG = "gd:lang-switch";

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Floating "back to top" button (appears after scrolling down a bit).
 * Also makes a language switch land at the very top of the page instead of wherever
 * Next.js would scroll the changed segment into view.
 */
export default function ScrollTop({ label }) {
  const pathname = usePathname();
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 600);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (sessionStorage.getItem(LANG_SWITCH_FLAG) !== "1") return;
    sessionStorage.removeItem(LANG_SWITCH_FLAG);
    const top = () => window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    top();
    const id = requestAnimationFrame(top); // again after the browser has laid out the new page
    return () => cancelAnimationFrame(id);
  }, [pathname]);

  return (
    <AnimatePresence>
      {show && (
        <motion.button
          type="button"
          aria-label={label}
          title={label}
          onClick={() => window.scrollTo({ top: 0, behavior: reducedMotion() ? "instant" : "smooth" })}
          initial={{ opacity: 0, y: 16, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.9 }}
          transition={{ duration: 0.2 }}
          className="fixed bottom-5 end-5 z-40 grid h-12 w-12 cursor-pointer place-items-center rounded-full bg-leaf text-white shadow-[0_10px_24px_-8px_rgba(16,38,12,0.55)] ring-2 ring-white/70 transition-colors hover:bg-[#6FA533] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#84B547] focus-visible:ring-offset-2 sm:bottom-7 sm:end-7 sm:h-[52px] sm:w-[52px]"
        >
          <FiArrowUp size={22} aria-hidden="true" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
