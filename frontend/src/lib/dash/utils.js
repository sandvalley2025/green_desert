export const clone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

export function getIn(obj, path) {
  return String(path)
    .split(".")
    .filter(Boolean)
    .reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

export function setIn(obj, path, value) {
  const keys = String(path).split(".").filter(Boolean);
  if (!keys.length) return value;
  const root = Array.isArray(obj) ? [...obj] : { ...(obj || {}) };
  let cur = root;
  keys.forEach((k, i) => {
    if (i === keys.length - 1) cur[k] = value;
    else {
      const next = cur[k];
      cur[k] = Array.isArray(next) ? [...next] : { ...(next || {}) };
      cur = cur[k];
    }
  });
  return root;
}

export const isMedia = (v) => v && typeof v === "object" && Array.isArray(v.files);

/** Turns form state (with populated media/crop objects) into the plain payload the API expects. */
export function toPayload(spec, value) {
  switch (spec.type) {
    case "image":
      return value ? value._id || value : null;
    case "images":
      return (value || []).map((m) => m._id || m);
    case "select":
      return value && typeof value === "object" ? value._id : value;
    case "strings":
      return (value || []).map((s) => String(s).trim()).filter(Boolean);
    case "array":
      return (value || []).map((v) => toPayload(spec.of, v));
    case "group":
      return Object.fromEntries(spec.fields.map((f) => [f.name, toPayload(f, value?.[f.name])]));
    case "number":
      return value === "" || value == null ? undefined : Number(value);
    case "localized":
      return { ar: value?.ar ?? "", en: value?.en ?? "" };
    default:
      return value;
  }
}

export function payloadFor(fields, value) {
  return Object.fromEntries(fields.filter((f) => f.type !== "readonly").map((f) => [f.name, toPayload(f, value?.[f.name])]));
}

export function emptyValue(spec) {
  switch (spec.type) {
    case "localized":
      return { ar: "", en: "" };
    case "switch":
      return spec.default ?? false;
    case "array":
    case "images":
    case "strings":
    case "icons":
      return [];
    case "group":
      return Object.fromEntries(spec.fields.map((f) => [f.name, emptyValue(f)]));
    case "image":
      return null;
    case "number":
      return spec.default ?? "";
    default:
      return spec.default ?? "";
  }
}

export const emptyFor = (fields) => Object.fromEntries(fields.map((f) => [f.name, emptyValue(f)]));

/** error message for a field path: exact match or any nested key */
export function errFor(errors, path) {
  if (!errors) return "";
  if (errors[path]) return errors[path];
  const k = Object.keys(errors).find((e) => e.startsWith(path + "."));
  return k ? errors[k] : "";
}

export const fmtDateTime = (iso, lang) => {
  try {
    return new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
  } catch {
    return "";
  }
};

export const fmtBytes = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

/** True when the public website shows this article (published and its date has come). Client-side only. */
export const isArticleLive = (a) => !!a?.published && (!a.publishedAt || new Date(a.publishedAt) <= new Date());
