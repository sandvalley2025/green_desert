import { cacheLife, cacheTag } from "next/cache";
import { BACKEND_URL } from "./config";

// Data layer for the public website. Every function is cached (Cache Components) and tagged so the
// dashboard can refresh it on demand via /internal/revalidate. If the API is unreachable we return
// null with a very short lifetime so the failure is never baked into the static shell.

// Fail fast if the API (or Atlas behind it) is slow, instead of stalling the whole render.
const API_TIMEOUT_MS = 10_000;

async function get(path) {
  const res = await fetch(`${BACKEND_URL}/api/public${path}`, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(API_TIMEOUT_MS),
  });
  if (res.status === 404) return { notFound: true };
  if (!res.ok) throw new Error(`API ${res.status}`);
  return res.json();
}

export async function getSite() {
  "use cache";
  cacheTag("site");
  cacheLife("hours");
  try {
    return await get("/site");
  } catch (e) {
    console.warn("[data] getSite failed:", e.message);
    cacheLife("seconds");
    return null;
  }
}

export async function getArticles(limit = 30) {
  "use cache";
  cacheTag("articles");
  cacheLife("hours");
  try {
    const data = await get(`/articles?limit=${limit}`);
    return data.items || [];
  } catch (e) {
    console.warn("[data] getArticles failed:", e.message);
    cacheLife("seconds");
    return [];
  }
}

/** Returned by getArticle when the API could not be reached (≠ null, which means "no such article"). */
export const UNAVAILABLE = { unavailable: true };

export async function getArticle(slug) {
  "use cache";
  cacheTag("articles", `article:${slug}`);
  cacheLife("hours");
  try {
    const data = await get(`/articles/${encodeURIComponent(slug)}`);
    return data.notFound ? null : data.item;
  } catch (e) {
    console.warn("[data] getArticle failed:", e.message);
    cacheLife("seconds");
    return UNAVAILABLE; // the page shows the error state, not a misleading 404
  }
}

export async function getSitemapData() {
  "use cache";
  cacheTag("articles");
  cacheLife("hours");
  try {
    return (await get("/sitemap")).articles || [];
  } catch {
    cacheLife("seconds");
    return [];
  }
}
