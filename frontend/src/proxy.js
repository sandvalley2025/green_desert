import { NextResponse } from "next/server";

const LOCALES = ["en", "ar"];
const DEFAULT_LOCALE = "en";
const SESSION_FLAG = "gd_session";
const PUBLIC_DASH = ["/dashboard/login", "/dashboard/forgot-password", "/dashboard/reset-password"];

/* ---------- real 404 status for unknown public paths ----------
 * A rewrite with { status: 404 } is honoured by `next dev` but not by the production server (it answers
 * 200). So for normal page loads the proxy fetches the localized not-found page from this same server
 * and returns its HTML with status 404. Client-side (RSC) navigations keep the rewrite so the router
 * can render the not-found UI. The HTML is cached briefly so bots probing random URLs stay cheap.
 */
const NOT_FOUND_HEADER = "x-gd-not-found"; // marks the internal fetch so it isn't 404'd again
const NOT_FOUND_TTL = 60_000;
const notFoundCache = new Map(); // locale → { html, at }
// how this server reaches itself (inside Docker the public host:port isn't reachable from within)
const SELF_URL = (process.env.SELF_URL || `http://127.0.0.1:${process.env.PORT || 3001}`).replace(/\/+$/, "");

async function notFoundResponse(request, locale) {
  const isRsc = request.headers.get("rsc") === "1" || request.headers.has("next-router-prefetch");
  const rewrite = () => NextResponse.rewrite(new URL(`/${locale}/not-found`, request.url), { status: 404 });
  if (isRsc) return rewrite();
  let hit = notFoundCache.get(locale);
  if (!hit || Date.now() - hit.at > NOT_FOUND_TTL) {
    try {
      const res = await fetch(`${SELF_URL}/${locale}/not-found`, { headers: { [NOT_FOUND_HEADER]: "1", accept: "text/html" }, signal: AbortSignal.timeout(8000) });
      if (!res.ok && res.status !== 404) throw new Error(`status ${res.status}`);
      hit = { html: await res.text(), at: Date.now() };
      notFoundCache.set(locale, hit);
    } catch (e) {
      console.warn("[proxy] not-found page fetch failed, falling back to rewrite:", e.message);
      return rewrite();
    }
  }
  return new NextResponse(hit.html, { status: 404, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}

export async function proxy(request) {
  const { pathname } = request.nextUrl;

  // ----- dashboard: optimistic redirect only (real auth is enforced by the API) -----
  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) {
    const hasSession = request.cookies.has(SESSION_FLAG);
    const isPublic = PUBLIC_DASH.some((p) => pathname === p || pathname.startsWith(p + "/"));
    if (!hasSession && !isPublic) return NextResponse.redirect(new URL("/dashboard/login", request.url));
    if (hasSession && pathname.startsWith("/dashboard/login")) return NextResponse.redirect(new URL("/dashboard", request.url));
    return NextResponse.next();
  }

  // ----- public site: every page lives under /en or /ar -----
  const locale0 = LOCALES.find((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));
  if (locale0) {
    // Only /{lang}, /{lang}/varieties, /{lang}/blog and /{lang}/blog/{slug} exist: anything else is a real 404 status.
    const rest = pathname.split("/").filter(Boolean).slice(1);
    const known = rest.length === 0 || (rest[0] === "varieties" && rest.length === 1) || (rest[0] === "blog" && rest.length <= 2);
    if (!known) {
      // the proxy's own fetch of the not-found page: let it render (any other visit to it is a 404 too)
      if (rest.length === 1 && rest[0] === "not-found" && request.headers.get(NOT_FOUND_HEADER) === "1") return NextResponse.next();
      return notFoundResponse(request, locale0);
    }
    return NextResponse.next();
  }

  const saved = request.cookies.get("NEXT_LOCALE")?.value;
  const locale = LOCALES.includes(saved) ? saved : DEFAULT_LOCALE;
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // skip Next internals, API/uploads (proxied to the backend), the revalidate hook and static files
  matcher: ["/((?!_next|api|uploads|internal|favicon.ico|robots.txt|sitemap.xml|icons|.*\\..*).*)"],
};
