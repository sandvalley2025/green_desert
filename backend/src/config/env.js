import "dotenv/config";

const required = (name, fallback) => {
  const v = process.env[name];
  if (v === undefined || v === "") return fallback;
  return v;
};

const trimSlash = (s) => (s || "").replace(/\/+$/, "");
const isProd = process.env.NODE_ENV === "production";

export const env = {
  isProd,
  port: Number(required("PORT", 8080)),
  mongoUri: required("MONGO_URI", ""),
  jwtSecret: required("JWT_SECRET", ""),
  jwtRefreshSecret: required("JWT_REFRESH_SECRET", ""),
  settingsSecret: required("SETTINGS_SECRET", ""),
  // Public URL of the website (CORS, reset-password links, cache revalidation)
  clientUrl: trimSlash(required("CLIENT_URL", "http://localhost:3001")),
  // Public URL of this API (informational / absolute links)
  publicApiUrl: trimSlash(required("PUBLIC_API_URL", "")),
  // Base used to build image URLs returned by the API ("/uploads" works with the Next.js rewrite)
  uploadsUrl: trimSlash(required("UPLOADS_URL", "/uploads")),
  cookieDomain: required("COOKIE_DOMAIN", undefined),
  cookieSecure: required("COOKIE_SECURE", isProd ? "true" : "false") === "true",
  cookieSameSite: required("COOKIE_SAMESITE", "lax"),
  revalidateSecret: required("REVALIDATE_SECRET", ""),
  // Address the API uses to reach the website's /internal/revalidate hook (server-to-server).
  // Defaults to CLIENT_URL; differs in Docker, e.g. http://frontend:3001.
  revalidateUrl: trimSlash(required("REVALIDATE_URL", required("CLIENT_URL", "http://localhost:3001"))),
  adminEmail: required("ADMIN_EMAIL", ""),
  adminPassword: required("ADMIN_PASSWORD", ""),
  adminName: required("ADMIN_NAME", "Admin"),
  maxUploadMb: Number(required("MAX_UPLOAD_MB", 8)),
  trustProxy: Number(required("TRUST_PROXY", 1)),
};

export function assertEnv() {
  const missing = [];
  if (!env.mongoUri) missing.push("MONGO_URI");
  if (!env.jwtSecret || env.jwtSecret.length < 16) missing.push("JWT_SECRET (min 16 chars)");
  if (!env.jwtRefreshSecret || env.jwtRefreshSecret.length < 16) missing.push("JWT_REFRESH_SECRET (min 16 chars)");
  if (missing.length) {
    console.error("\n[env] Missing or invalid variables:\n  - " + missing.join("\n  - ") + "\nSee backend/.env.example\n");
    process.exit(1);
  }
}
