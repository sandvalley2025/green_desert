// Picks the right language from a { ar, en } object, falling back to the other one.
export function pick(obj, lang) {
  if (obj == null) return "";
  if (typeof obj === "string") return obj;
  const other = lang === "ar" ? "en" : "ar";
  return obj[lang] || obj[other] || "";
}

export const fmtDate = (iso, lang) => {
  try {
    return new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(iso));
  } catch {
    return "";
  }
};

export const tpl = (s, vars = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");

// Safe JSON for <script type="application/ld+json">
export const jsonLd = (data) => JSON.stringify(data).replace(/</g, "\\u003c");

export const absUrl = (base, url) => (!url ? "" : /^https?:\/\//.test(url) ? url : `${base}${url.startsWith("/") ? "" : "/"}${url}`);
