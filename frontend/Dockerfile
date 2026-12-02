# Green Desert website + dashboard (Next.js, standalone output) — production image
#
# Build-time values (baked into the bundle by Next.js, pass as --build-arg):
#   NEXT_PUBLIC_SITE_URL  public URL of the website (canonical URLs, sitemap, Open Graph)
#   BACKEND_URL           API address used by the /api + /uploads rewrites (serialized at build time)
#   NEXT_PUBLIC_API_URL   browser API base, default "/api" (through the rewrite)
# Runtime values (env_file / -e): REVALIDATE_SECRET, BACKEND_URL (server-side data fetching).
#
# The API doesn't have to be reachable during the build: data fetches fail soft and those parts render
# at request time instead of being baked into the static shell.

# ---------- 1. dependencies ----------
FROM node:24-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# ---------- 2. build ----------
FROM node:24-slim AS builder
WORKDIR /app
ARG NEXT_PUBLIC_SITE_URL=http://localhost:3001
ARG BACKEND_URL=http://backend:8080
ARG NEXT_PUBLIC_API_URL=/api
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    BACKEND_URL=$BACKEND_URL \
    NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ---------- 3. runtime ----------
FROM node:24-slim AS runner
ENV NODE_ENV=production \
    PORT=3001 \
    HOSTNAME=0.0.0.0 \
    NEXT_TELEMETRY_DISABLED=1
WORKDIR /app

# standalone server + static assets (server.js serves them when copied next to it)
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public

USER node
EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3001)+'/robots.txt').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
