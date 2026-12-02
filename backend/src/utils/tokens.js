import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export const ACCESS_COOKIE = "gd_at";
export const REFRESH_COOKIE = "gd_rt";
export const SESSION_FLAG = "gd_session";

const ACCESS_TTL = 15 * 60; // 15 min
export const REFRESH_TTL_LONG = 30 * 24 * 3600; // 30 days
export const REFRESH_TTL_SHORT = 24 * 3600; // 1 day

export const signAccess = (admin) => jwt.sign({ sub: String(admin._id), tv: admin.tokenVersion }, env.jwtSecret, { expiresIn: ACCESS_TTL });
export const signRefresh = (admin, ttl, remember) =>
  jwt.sign({ sub: String(admin._id), tv: admin.tokenVersion, r: remember ? 1 : 0 }, env.jwtRefreshSecret, { expiresIn: ttl });
export const verifyAccess = (t) => jwt.verify(t, env.jwtSecret);
export const verifyRefresh = (t) => jwt.verify(t, env.jwtRefreshSecret);

const base = () => ({
  secure: env.cookieSecure,
  sameSite: env.cookieSameSite,
  ...(env.cookieDomain ? { domain: env.cookieDomain } : {}),
});

export function setAuthCookies(res, admin, remember = true) {
  const rttl = remember ? REFRESH_TTL_LONG : REFRESH_TTL_SHORT;
  const common = base();
  // Session cookies (no maxAge) when "remember me" is off, so closing the browser logs out.
  const age = (s) => (remember ? { maxAge: s * 1000 } : {});
  res.cookie(ACCESS_COOKIE, signAccess(admin), { ...common, httpOnly: true, path: "/", ...age(ACCESS_TTL) });
  res.cookie(REFRESH_COOKIE, signRefresh(admin, rttl, remember), { ...common, httpOnly: true, path: "/api/auth", ...age(rttl) });
  // Non-secret presence flag so the Next.js proxy can do an optimistic redirect.
  res.cookie(SESSION_FLAG, "1", { ...common, httpOnly: false, path: "/", ...age(rttl) });
}

export function clearAuthCookies(res) {
  const common = base();
  res.clearCookie(ACCESS_COOKIE, { ...common, httpOnly: true, path: "/" });
  res.clearCookie(REFRESH_COOKIE, { ...common, httpOnly: true, path: "/api/auth" });
  res.clearCookie(SESSION_FLAG, { ...common, path: "/" });
}
