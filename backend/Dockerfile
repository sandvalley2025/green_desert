# Green Desert API — production image
# Build:  docker build -t green-desert-api ./backend
# Run:    docker run --env-file backend/.env -p 8080:8080 -v gd_uploads:/app/uploads green-desert-api
# Debian slim (glibc) rather than Alpine: sharp ships prebuilt glibc binaries.

# ---------- 1. production dependencies ----------
FROM node:24-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force

# ---------- 2. runtime ----------
FROM node:24-slim
ENV NODE_ENV=production \
    PORT=8080
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
# source + the committed processed images (seed the uploads volume on first run); see .dockerignore
COPY --chown=node:node . .
RUN mkdir -p uploads && chown -R node:node uploads

USER node
EXPOSE 8080

# no curl in slim images: use Node's fetch
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8080)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "src/server.js"]
