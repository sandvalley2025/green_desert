import { NextResponse } from "next/server";

const LOCALES = ["en", "ar"];
const DEFAULT_LOCALE = "en";
const SESSION_FLAG = "gd_session";
const PUBLIC_DASH = ["/dashboard/login", "/dashboard/forgot-password", "/dashboard/reset-password"];

export function proxy(request) {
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
    if (!known) return NextResponse.rewrite(new URL(`/${locale0}/not-found`, request.url), { status: 404 });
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
