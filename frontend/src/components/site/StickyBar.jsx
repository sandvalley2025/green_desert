"use client";

import { useEffect, useState } from "react";

/**
 * Fixed top bar that slides in once the page is scrolled past `after` px (i.e. past the page's own
 * header), so the navigation stays reachable everywhere. While hidden it is `inert` (no duplicate
 * nav for keyboard / screen-reader users).
 */
export default function StickyBar({ children, after = 220 }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > after);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [after]);

  return (
    <div
      inert={!show}
      aria-hidden={!show}
      className={`fixed inset-x-0 top-0 z-40 transition-[translate,box-shadow] duration-300 ease-out motion-reduce:transition-none ${show ? "translate-y-0 shadow-[0_6px_24px_-12px_rgba(16,38,12,.35)]" : "-translate-y-full shadow-none"}`}
    >
      {children}
    </div>
  );
}
