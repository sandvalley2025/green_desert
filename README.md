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

## 3. After first login (Dashboard → Settings)
1. **General** – logo, phones, emails, social links
2. **Email** – receiver address + SMTP (Gmail: use an *App Password*), press *Send test email*
3. **Telegram** – bot token from @BotFather, *Detect chats*, *Send test message*
4. **Tracking pixels** – Meta Pixel ID (and optional GA4 / GTM)
5. **SEO** – default title/description/share image

## 4. How it fits together
- Browser → website origin only: `/api/*` and `/uploads/*` are proxied to the API by Next.js (`BACKEND_URL`), so auth cookies are first-party.
- Auth: httpOnly cookies (15-min access + 30-day refresh, rotated), account lock after 5 failed logins, password reset by email, password change signs out other devices.
- Every dashboard save tells the website to drop its cache, so changes are live immediately.
- Dashboard data is cached in the browser (TanStack Query): switching tabs doesn't re-hit the server.
- Images: validated by decoding, EXIF stripped, converted to WebP in 3 sizes + blur placeholder, stored in `backend/uploads/`. In-use images can't be deleted; "Replace file" swaps them everywhere.
- Contact form → saved → emailed + sent to Telegram (delivery status shown per message).
