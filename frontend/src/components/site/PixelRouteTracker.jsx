"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/** Fires page-view events on client-side navigations (the pixel snippets cover the first load). */
export function PixelRouteTracker() {
  const pathname = usePathname();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (window.fbq) window.fbq("track", "PageView");
    if (window.gtag) window.gtag("event", "page_view", { page_path: pathname });
  }, [pathname]);
  return null;
}
