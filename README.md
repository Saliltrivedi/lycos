# Lycos Computer Education: Website, Admin Panel & API

A fully dynamic institute website. **Every piece of public content** (banners, courses, fees, gallery, testimonials, contact details, colours, menus, SEO…) comes from PostgreSQL through a REST API and is edited in the admin panel at `/admin`.

| Folder | What it is | Stack |
| --- | --- | --- |
| `frontend/` | Public website + admin panel | Next.js 14 (App Router), React 18, TypeScript, Bootstrap 5.3 (SCSS) + React-Bootstrap, TanStack Query, React Hook Form + Zod, TipTap, Swiper, Recharts |
| `backend/` | REST API | Node 20, Express 5, TypeScript, Prisma + PostgreSQL, JWT (httpOnly cookies), Zod, Multer + Sharp, Helmet, Winston, Nodemailer, Swagger |

---

## 1. Quick start (local development)

**Requirements:** Node.js 20+, npm, and PostgreSQL 15+ (or Docker to run Postgres for you).

```bash
# 1) Database: either use your own Postgres, or start one with Docker:
docker compose up -d db

# 2) API
cd backend
cp .env.example .env          # then edit: set JWT_ACCESS_SECRET and REVALIDATE_SECRET (see §3)
npm install
npx prisma migrate dev        # creates the tables
npm run seed                  # Super Admin + sample content
npm run dev                   # http://localhost:5050  (docs: http://localhost:5050/api/docs)

# 3) Website (new terminal)
cd frontend
cp .env.example .env          # set REVALIDATE_SECRET to the same value as the backend
npm install
npm run dev                   # http://localhost:3000   admin: http://localhost:3000/admin
```

> **Why port 5050?** On macOS, port 5000 is used by AirPlay Receiver, so the API defaults to 5050.

### Default admin login

| Email | Password |
| --- | --- |
| `admin@lycoseducation.com` | `Admin@12345` |

These come from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` in `backend/.env`. **Change the password right after the first login** (Admin → My profile).

### Seed commands

| Command | What it does |
| --- | --- |
| `npm run seed` | First-time seed: Super Admin + sample content. Refuses to run if the site already has content. |
| `npm run seed:reset` | **Replaces all website content** with the samples (admin users are kept). |
| `npm run seed:admin` | Only creates the Super Admin from `.env`. Safe on a live site. |

The seed prints a few sample certificate codes you can try at `/verify-certificate`.

---

## 2. Useful scripts

| Backend (`backend/`) | |
| --- | --- |
| `npm run dev` | API with auto-reload |
| `npm run build` / `npm start` | Compile to `dist/` and run |
| `npm run prisma:migrate` | Create/apply a migration after editing `prisma/schema.prisma` |
| `npm run prisma:deploy` | Apply migrations in production |
| `npm run lint` / `npm run typecheck` / `npm run format` | Code quality |

| Frontend (`frontend/`) | |
| --- | --- |
| `npm run dev` | Website with hot reload |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` / `npm run typecheck` / `npm run format` | Code quality |

---

## 3. Environment variables

Both apps ship an `.env.example`. Copy it to `.env`. **`.env` files are git-ignored and must never be committed.**

Generate secrets with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### `backend/.env`

| Variable | Purpose |
| --- | --- |
| `PORT` | API port (default `5050`) |
| `DATABASE_URL` | PostgreSQL connection string |
| `FRONTEND_URL` | Website origin(s), comma-separated. Used for the CORS whitelist and links in emails/QR codes |
| `API_PUBLIC_URL` | Public URL of the API |
| `JWT_ACCESS_SECRET` | **Required.** Long random string for signing access tokens |
| `JWT_ACCESS_EXPIRES` / `REFRESH_TOKEN_DAYS` | Session lifetimes (default 15 min / 7 days) |
| `COOKIE_SECURE` | `true` in production (HTTPS only) |
| `COOKIE_DOMAIN` | Optional, e.g. `.yourdomain.com` if API and site are on sub-domains |
| `SEED_ADMIN_*` | First Super Admin created by the seed |
| `STORAGE_DRIVER` | `local` (files in `UPLOAD_DIR`) or `s3` (any S3-compatible storage: AWS S3, Cloudflare R2, DigitalOcean Spaces…) |
| `S3_*` | Bucket, region, endpoint, keys and public base URL when using `s3` |
| `SMTP_*`, `MAIL_FROM` | Optional. Enables enquiry notifications and password-reset emails. Without SMTP, reset links are written to the API log |
| `ADMIN_NOTIFY_EMAIL` | Where enquiry notifications go (defaults to the first email in Contact Settings) |
| `REVALIDATE_SECRET` | Shared with the frontend. Lets the API refresh website pages instantly after an admin edit |
| `REVALIDATE_URL` | Optional internal URL of the website for those refreshes, if different from `FRONTEND_URL` (Docker: `http://web:3000`) |

### `frontend/.env`

| Variable | Purpose |
| --- | --- |
| `BACKEND_URL` | Where the website reaches the API (server-side fetches and the `/api/v1` + `/uploads` proxy). **Read at build time** |
| `NEXT_PUBLIC_SITE_URL` | Public website URL (canonical links, sitemap, Open Graph) |
| `REVALIDATE_SECRET` | Same value as the backend |
| `REVALIDATE_SECONDS` | Fallback refresh interval for public pages (default 300) |
| `NEXT_PUBLIC_IMAGE_HOSTS` | Extra image hostnames (e.g. your S3/CDN domain) |

---

## 4. How it fits together

- **The browser only talks to the website's domain.** Next.js proxies `/api/v1/*` and `/uploads/*` to the API, so auth cookies are first-party (`SameSite=Lax`) and no CORS is needed in the browser.
- **Public pages are static and refresh on demand (ISR).** They are pre-rendered and cached. When an admin saves anything, the API calls `/api/revalidate` on the website with the affected cache tags, so changes appear within seconds. As a fallback, pages also refresh every `REVALIDATE_SECONDS`.
- **Theme colours** from Website Settings are injected as CSS variables at render time. No rebuild is needed to rebrand.
- **Uploads** are checked by file signature (not just extension), limited to 5 MB per image and 50 MB per video, given random names, and images are converted to WebP in 400/800/1600 px sizes.

### Security summary

- Passwords hashed with bcrypt (cost 12) and a strong-password policy.
- Account lockout for 15 minutes after 5 failed logins.
- Short-lived access token plus a 7-day refresh token in httpOnly cookies. Refresh tokens are stored hashed and rotated on each use; reusing an old one revokes all sessions.
- CSRF protection (double-submit token) on every cookie-authenticated admin write.
- Role-based access (Super Admin / Admin / Editor), enforced in the API and mirrored in the UI.
- Helmet security headers, strict CORS whitelist, `hpp`, JSON size limits.
- Rate limits on login, password reset, enquiry form (5 per 10 min) and certificate verification (10 per min).
- Rich text sanitised on the server. All queries go through Prisma (parameterised).
- Certificate verification codes: 12 random characters from an unambiguous alphabet.
- Every admin change is recorded in the Activity Log.

### Roles

| | Super Admin | Admin | Editor |
| --- | :-: | :-: | :-: |
| Courses, categories, certificates (add/edit), gallery, testimonials, announcements, media | ✓ | ✓ | ✓ |
| Banners, home page, about, faculty, enquiries, contact settings, SEO, deleting certificates, import/export, activity log | ✓ | ✓ | |
| Website settings (brand, colours, menus, maintenance), admin users | ✓ | | |

### API documentation

Swagger UI is served at **`/api/docs`** (JSON at `/api/docs.json`). Public endpoints live under `/api/v1/...`; admin endpoints under `/api/v1/admin/...` and require a session.

---

## 5. Deployment

### Option A: Vercel (website) + Render/Railway/VPS (API) + managed Postgres

1. **Database:** create a PostgreSQL 15+ database on [Neon](https://neon.tech), [Supabase](https://supabase.com) or AWS RDS. Copy the connection string (add `?sslmode=require` if the provider needs it).
2. **API** (Render "Web Service", Railway, or any VPS):
   - Root directory `backend`. Build: `npm ci && npx prisma generate && npm run build`. Start: `npx prisma migrate deploy && node dist/server.js`.
   - Set the env vars from §3: `NODE_ENV=production`, `COOKIE_SECURE=true`, `FRONTEND_URL=https://www.yourdomain.com`, strong secrets.
   - **Uploads:** hosts like Render have ephemeral disks, so either attach a persistent disk at `UPLOAD_DIR` or set `STORAGE_DRIVER=s3` (S3/R2/Spaces) and add the bucket's domain to the frontend's `NEXT_PUBLIC_IMAGE_HOSTS`.
   - Run `npm run seed` once (Render shell), or `npm run seed:admin` if you don't want the sample content.
3. **Website** on Vercel: import the repo, set root directory `frontend`, and set `BACKEND_URL=https://api.yourdomain.com`, `NEXT_PUBLIC_SITE_URL=https://www.yourdomain.com` and `REVALIDATE_SECRET`.
4. Point your domain at Vercel and the API sub-domain at the API host.

### Option B: a single VPS with Docker

```bash
# on the server (Docker + Docker Compose installed)
git clone <your repo> lycos && cd lycos
cat > .env <<'ENV'
FRONTEND_URL=https://www.yourdomain.com
API_PUBLIC_URL=https://www.yourdomain.com
JWT_ACCESS_SECRET=<random>
REVALIDATE_SECRET=<random>
COOKIE_SECURE=true
SEED_ADMIN_PASSWORD=<strong password>
ENV
docker compose up -d --build
docker compose exec api npm run seed
```

Then put Nginx or Caddy in front with HTTPS and proxy your domain to `localhost:3000`. Only the website needs to be public: it proxies `/api/v1` and `/uploads` to the API internally. Also change the database password in `docker-compose.yml`.

### After going live

- Log in, change the admin password, and replace the sample content (fees, faculty names/photos, gallery, testimonials, YouTube video) with real data.
- Admin → **SEO**: set titles, descriptions and a share image. Admin → **Contact Settings**: paste your Google Maps embed link.
- Submit `https://www.yourdomain.com/sitemap.xml` in Google Search Console.

---

## 6. Project structure

```
backend/
  prisma/            schema.prisma, migrations, seed.ts (+ seed-art.ts generates sample images)
  src/
    config/          env (validated with Zod), prisma client, logger
    middlewares/     auth & roles, CSRF, validation, rate limits, uploads, error handler
    modules/         auth, settings, courses, certificates, enquiries, content (banners, gallery…),
                     about, users, dashboard, activity, media, public (read-only website API)
    utils/           storage (local/S3), mailer, sanitize, pagination, revalidation…
    docs/            OpenAPI / Swagger spec
frontend/
  src/app/(public)/  website pages (home, about, courses, gallery, verify, contact, announcements)
  src/app/admin/     admin panel (login, dashboard and every module)
  src/components/    public/, admin/ (DataTable, ResourceManager, form fields…), ui/
  src/lib/           API clients, SEO helpers, theme, utilities
  src/styles/        design system (custom.scss) and admin styles (admin-panel.scss)
```
