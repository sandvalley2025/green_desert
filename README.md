# Green Desert — Website + CMS

Next.js website (English `/en` + Arabic `/ar`) and a CMS dashboard (`/dashboard`), backed by an Express + MongoDB API.

## 1. Configure

**backend/.env** (copy `backend/.env.example`)
| Variable | What |
|---|---|
| `MONGO_URI` | MongoDB Atlas connection string |
| `JWT_SECRET`, `JWT_REFRESH_SECRET` | two different random strings, 32+ chars |
| `SETTINGS_SECRET` | encrypts SMTP password / Telegram token in the DB |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | the first admin (created on first start) |
| `CLIENT_URL` | public URL of the website |
| `REVALIDATE_SECRET` | same value as in the frontend |
| `UPLOADS_URL`, `COOKIE_DOMAIN`, `COOKIE_SECURE`, `PORT` … | see the file, all optional |

**frontend/.env.local** (copy `frontend/.env.example`)
`BACKEND_URL`, `NEXT_PUBLIC_SITE_URL`, `REVALIDATE_SECRET`.

Generate secrets: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

## 2. Run

```bash
cd backend  && npm install && npm run seed && npm run dev      # API on :8080
cd frontend && npm install && npm run dev                      # site on :3001
```
`npm run seed` imports all content from the reference design (images, 14 varieties, 6 articles, EN+AR text). `npm run seed:force` wipes content (not the admin or messages) and re-imports.
For a production build start the API first (`next build` reads content from it), then `npm run build && npm start`.

Dashboard: `/dashboard` — sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`. Change the password in **Account**.

### Run with Docker

```bash
# 1. fill backend/.env and frontend/.env.local (same as above)
# 2. optional: cp .env.example .env   → SITE_URL (public URL, baked into the build), WEB_PORT, API_PORT
docker compose up -d --build          # website http://localhost:3004  (API on :5004, optional)
docker compose logs -f                # follow logs
docker compose down                   # stop (add -v to also delete the uploads volume)
```

- `backend/Dockerfile`, `frontend/Dockerfile` (Next.js `output: "standalone"`), `docker-compose.yml` at the root. Images run as a non-root user and have health checks; no `.env` file is copied into an image.
- Processed images live in the `uploads` volume; it is pre-filled from `backend/uploads` the first time.
- Inside Compose the website reaches the API at `http://backend:8080` and the API refreshes the website cache at `http://frontend:3001` (`REVALIDATE_URL`) — set automatically.
- For production: put the real public URL in `SITE_URL` (root `.env`; Compose passes it to the API as `CLIENT_URL` too), set `COOKIE_SECURE=true`, put a TLS reverse proxy (Caddy/Nginx/Traefik) in front of port 3004, and allow the server's IP in MongoDB Atlas. Changing `SITE_URL` needs a rebuild.
- `npm run seed` reads the design reference folder, which is not in the image — run it from your machine (`cd backend && npm run seed`) against the same `MONGO_URI`.

## 3. After first login (Dashboard)
First: **Website → Site identity** (logo, favicon, site name) and **Home page → Footer** (phones, emails, social links). Then under **Settings**:
1. **Email** – receiver address + SMTP (Gmail: use an *App Password*), press *Send test email*
2. **Telegram** – bot token from @BotFather, *Detect chats*, *Send test message*
3. **Tracking pixels** – Meta Pixel ID (and optional GA4 / GTM)
4. **SEO** – default title/description/share image

## 4. How it fits together
- Browser → website origin only: `/api/*` and `/uploads/*` are proxied to the API by Next.js (`BACKEND_URL`), so auth cookies are first-party.
- Auth: httpOnly cookies (15-min access + 30-day refresh, rotated), account lock after 5 failed logins, password reset by email, password change signs out other devices.
- Every dashboard save tells the website to drop its cache, so changes are live immediately.
- Dashboard data is cached in the browser (TanStack Query): switching tabs doesn't re-hit the server.
- Images: validated by decoding, EXIF stripped, converted to WebP in 3 sizes + blur placeholder, stored in `backend/uploads/`. In-use images can't be deleted; "Replace file" swaps them everywhere.
- Contact form → saved → emailed + sent to Telegram (delivery status shown per message).
