export const LOCALES = ["en", "ar"];
export const DEFAULT_LOCALE = "en";
export const hasLocale = (l) => LOCALES.includes(l);
export const dirOf = (l) => (l === "ar" ? "rtl" : "ltr");
export const otherLocale = (l) => (l === "ar" ? "en" : "ar");

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3001").replace(/\/+$/, "");
// Server-side only: direct backend address for data fetching.
export const BACKEND_URL = (process.env.BACKEND_URL || "http://localhost:8080").replace(/\/+$/, "");
// Browser: relative by default so the Next.js rewrite proxies to the API (first-party cookies).
export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "/api").replace(/\/+$/, "");
