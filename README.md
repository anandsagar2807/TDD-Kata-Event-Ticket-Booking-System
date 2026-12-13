# 🎫 TicketFlow — Event Ticket Booking System

A production-ready full-stack ticket booking platform: users can discover events, book
seats atomically and manage cancellations; admins manage the catalogue and seat inventory.

**Stack:** Express + TypeScript + Prisma (Supabase PostgreSQL) · React 18 + Vite + Tailwind + React Query

---

## ✨ Features

| Area | What's included |
| --- | --- |
| Auth | Register / login, bcrypt hashing (10 rounds), JWT (24 h) in `localStorage`, protected routes |
| Events | CRUD (admin), auto-generated unique codes (`EVT-YYYY-NNN`), future-date rules, seat inventory |
| Booking | Atomic seat reservation in a DB transaction, price snapshot, ticket limits, per-user booking list |
| Cancellation | Owner-only, pre-start only, seat release, no double cancel |
| Search | Free text (name/venue), category, date range, price range, pagination |
| Admin | Create / edit events, add seats, delete events |
| UX | Responsive dark UI, animations, spinner/empty/error states, toasts, accessible dialogs |

---

## 📁 Project structure

```
ticket-booking-system/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma          # Supabase/PostgreSQL schema
│   │   └── seed.ts                # demo admin, user and events
│   ├── src/
│   │   ├── config/env.ts          # Zod-validated environment
│   │   ├── controllers/           # auth, event, booking
│   │   ├── data/                  # Store interface + Prisma & in-memory implementations
│   │   ├── lib/                   # auth (bcrypt/jwt), errors, presenters, prisma client
│   │   ├── middleware/            # authenticate, requireAdmin, validate
│   │   ├── routes/                # /api/auth, /api/events, /api/bookings
│   │   ├── validators/            # Zod request schemas
│   │   ├── app.ts                 # express app factory (DI-friendly)
│   │   └── index.ts               # server bootstrap + graceful shutdown
│   └── tests/                     # Jest + Supertest (60 tests)
├── frontend/
│   ├── src/
│   │   ├── components/            # Layout, EventCard, BookingModal, EventForm, filters, guards
│   │   ├── hooks/                 # useAuth, useToast
│   │   ├── lib/                   # formatting helpers
│   │   ├── pages/                 # Home, EventDetails, Login, Register, MyBookings, Admin, 404
│   │   ├── services/              # axios client, typed API layer, shared types
│   │   ├── App.tsx / main.tsx
│   │   └── index.css              # Tailwind layers + design tokens
│   └── tests/                     # Vitest + React Testing Library (18 tests)
├── package.json                   # convenience scripts
└── README.md
```

---

## 🧰 Prerequisites

- Node.js 20+ (tested on 22)
- A free [Supabase](https://supabase.com) project (hosted PostgreSQL)
- npm 10+

---

## 🗄️ 1. Create the Supabase database

1. Create a project at [database.new](https://database.new) and wait for provisioning.
2. Open **Project Settings → Database → Connection string**.
3. Copy **two** URLs (the project uses a pooler for traffic and a direct link for migrations):
   - **Transaction pooler** (port `6543`) → `DATABASE_URL`. Keep `?pgbouncer=true&connection_limit=1`
     (required by Prisma behind PgBouncer).
   - **Direct connection** (port `5432`) → `DIRECT_URL`.

> Use the connection strings together with your database password. URL-encode special
> characters in the password (e.g. `@` → `%40`).

---

## ⚙️ 2. Backend setup

```bash
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env
```

Fill in `backend/.env`:

```ini
DATABASE_URL="postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1"
DIRECT_URL="postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres"
JWT_SECRET="a-long-random-string-at-least-16-chars"
JWT_EXPIRES_IN="24h"
BCRYPT_ROUNDS=10
PORT=4000
CORS_ORIGIN="http://localhost:5173"
NODE_ENV="development"
```

Create the schema and demo data:

```bash
npx prisma generate
npx prisma migrate dev --name init     # or: npx prisma db push (quick start)
npm run seed                           # admin@tickets.dev / Admin@12345, user@tickets.dev / User@12345
npm run dev                            # http://localhost:4000
```

**No database yet?** Run the API with `DATA_STORE=memory` (`set DATA_STORE=memory` on Windows) and it seeds
`admin@tickets.dev / Admin@12345`, `user@tickets.dev / User@12345` plus 4 demo events into an in-memory
store, so you can click through the whole app immediately (data resets on restart).

### Backend scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Hot-reloading API (tsx watch) |
| `npm run build` / `npm start` | Compile to `dist/` and run |
| `npm run typecheck` | Strict TypeScript check |
| `npm test` / `npm run test:coverage` | Jest + Supertest suite / with coverage |
| `npm run db:push`, `db:migrate`, `db:studio` | Prisma helpers |
| `npm run seed` | Seed admin, demo user and 4 events |

---

## 💻 3. Frontend setup

```bash
cd frontend
npm install
cp .env.example .env        # Windows: copy .env.example .env
npm run dev                 # http://localhost:5173
```

`frontend/.env`:

```ini
VITE_API_URL="/api"         # Vite proxies /api -> http://localhost:4000
```

To target a deployed API instead, set `VITE_API_URL="https://your-api.example.com/api"` and add
that origin to the backend's `CORS_ORIGIN`.

### Frontend scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Vite dev server with API proxy |
| `npm run build` | Type-check + production build |
| `npm run typecheck` | TypeScript check |
| `npm test` | Vitest + React Testing Library |

---

## 🔐 Environment variables

| Variable | Where | Required | Notes |
| --- | --- | --- | --- |
| `DATABASE_URL` | backend | for Supabase | Pooler URL; omitting it enables the in-memory store |
| `DIRECT_URL` | backend | for migrations | Direct (non-pooled) Supabase URL |
| `JWT_SECRET` | backend | ✅ | ≥ 16 chars; use a long random value in production |
| `JWT_EXPIRES_IN` | backend | – | defaults to `24h` |
| `BCRYPT_ROUNDS` | backend | – | 10 by default; forced to ≥ 10 when `NODE_ENV=production` |
| `PORT` | backend | – | defaults to `4000` |
| `CORS_ORIGIN` | backend | – | comma-separated allowed origins |
| `DATA_STORE` | backend | – | `auto` (default), `memory` (demo, no DB) or `supabase` |
| `VITE_API_URL` | frontend | – | defaults to `/api` |


---

## 📡 API reference

Base URL: `http://localhost:4000/api`. Authenticated routes expect
`Authorization: Bearer <token>`. Errors use `{ "error": { "message": string, "details"?: [...] } }`.

### Auth

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| POST | `/auth/register` | – | `{ name, email, password }` → `{ user, token }` (201) |
| POST | `/auth/login` | – | `{ email, password }` → `{ user, token }` |
| GET | `/auth/me` | ✅ | Current profile |

### Events

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| GET | `/events` | – | Upcoming events (max 100, date ascending) |
| GET | `/events/search` | – | Filters + pagination (see below) |
| GET | `/events/:id` | – | Event details |
| POST | `/events` | admin | Create event (code auto-generated) |
| PUT | `/events/:id` | admin | Update any mutable field |
| DELETE | `/events/:id` | admin | Delete event (cascades bookings) |
| POST | `/events/:id/add-seats` | admin | `{ count }` → increases `seatsAvailable` |
| POST | `/events/:id/book` | ✅ | `{ ticketCount }` → `{ booking }` (201) |

**Search parameters:** `q`, `category` (`concert|conference|sports|theatre`), `minDate`,
`maxDate` (ISO), `minPrice`, `maxPrice`, `page` (default 1), `limit` (default 10, max 100),
`includePast` (`true|false`). Response:
`{ events: Event[], pagination: { page, limit, total, totalPages } }`.

### Bookings

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| GET | `/bookings/me` | ✅ | Current user's bookings (newest first, includes event) |
| POST | `/bookings/:id/cancel` | ✅ | Cancel own booking, release seats |

### Business rules enforced server-side

- Passwords hashed with bcrypt; JWT expires after 24 h.
- Event codes are unique and sequential: `EVT-<year>-<sequence padded to 3>`.
- Events cannot be created or moved into the past; `seatsAvailable ≥ 1` when creating.
- A booking requires `1 ≤ ticketCount ≤ seatsAvailable` and a future event.
- `totalPrice` is a snapshot of `ticketPrice × ticketCount` at booking time.
- Seat deduction and booking creation happen in one transaction (`reserveSeats` uses an
  atomic conditional `UPDATE`, so seats can never go negative).
- Cancelling requires ownership, `confirmed` status and a future event; it returns seats.

---

## 🧪 Testing

```bash
cd backend  && npm test              # 60 Jest + Supertest tests
cd backend  && npm run test:coverage # ~98% lines / ~97% statements
cd frontend && npm test              # 18 Vitest + React Testing Library tests
```

The backend suite runs against `MemoryStore`, which implements the exact same `Store`
interface as the Prisma implementation — so every controller, validator, route and business
rule is exercised without a live database. `PrismaStore` is a thin, typed mapping layer
(excluded from coverage because it requires Supabase).

Coverage (backend): **97.6 % statements · 98.7 % lines · 98.0 % functions · 78.6 % branches**.

---

## 🏗️ Design notes

- **Data layer abstraction** — `src/data/store.ts` defines `Store`; `PrismaStore` (Supabase) and
  `MemoryStore` (tests/demo) implement it. `createApp(store)` receives the store, so the API is
  trivially testable and swappable.
- **Validation** — every request body/query/param passes through Zod; failures return `400`
  with a field-level `details` array.
- **Errors** — `ApiError` (status + message) is mapped centrally; Prisma `P2002`/`P2025` become
  `409`/`404`; unexpected errors return `500` without leaking internals.
- **Frontend state** — React Query owns server state (`events`, `bookings`), React Context owns
  the auth session; axios attaches the JWT automatically and signs the user out on `401`.
- **Accessibility/UX** — labelled inputs, `role="dialog"` booking modal with Escape handling,
  disabled states for sold-out/past events, `aria-live` toasts, mobile-first responsive layout.

---

## ☁️ Deployment

### Backend (Render / Railway / Fly.io / any Node 20+ host)

| Setting | Value |
|---|---|
| Build command | `npm install && npm run build` (`postinstall` runs `prisma generate`) |
| Start command | `npm start` |
| Health check | `GET /health` → `{"status":"ok","storage":"supabase-postgres"}` |

Environment variables:

```ini
DATABASE_URL=postgresql://postgres.<ref>:<encoded-password>@aws-<n>-<region>.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1
DIRECT_URL=postgresql://postgres.<ref>:<encoded-password>@aws-<n>-<region>.pooler.supabase.com:5432/postgres
JWT_SECRET=<32+ random characters>
JWT_EXPIRES_IN=24h
BCRYPT_ROUNDS=10
NODE_ENV=production
CORS_ORIGIN=https://your-frontend-domain
```

> If the host cannot reach port `6543`, use the session pooler on `5432` for `DATABASE_URL` too
> (remove `pgbouncer=true`). Both work with Prisma.

After the first deploy run `npx prisma db push` (or `npx prisma migrate deploy`) once against the
production database, then optionally `npm run seed`.

### Frontend (Vercel — recommended)

1. Import the repository, set **Root Directory** to `frontend` (framework auto-detects Vite).
2. `vercel.json` is already included: SPA rewrites for React Router + immutable caching for `/assets/*`.
3. Environment variable: `VITE_API_URL=https://<your-backend-domain>/api`.
4. Deploy, then add that frontend URL to the backend's `CORS_ORIGIN` and redeploy the API.

**Netlify alternative:** build command `npm run build`, publish directory `dist`, and add an SPA
redirect (`/* /index.html 200`). **Static hosting on any CDN** works the same way — the app only
needs the `VITE_API_URL` baked in at build time.

### Go-live checklist

- [ ] `JWT_SECRET` is long, random and unique (never reuse the development value)
- [ ] `CORS_ORIGIN` is the exact deployed frontend origin (HTTPS, no trailing slash)
- [ ] Database password is rotated and URL-encoded in both connection strings
- [ ] `NODE_ENV=production` (this also forces bcrypt to ≥ 10 rounds)
- [ ] API health check + one booking flow verified on the deployed URLs
- [ ] Backups/PITR enabled in Supabase

---

## 🚀 Quick start (TL;DR)

```bash
npm run install:all

# terminal 1
cd backend && copy .env.example .env   # add Supabase URLs + JWT secret
npx prisma generate && npx prisma db push && npm run seed && npm run dev

# terminal 2
cd frontend && copy .env.example .env && npm run dev
```

Open http://localhost:5173, register a user, then sign in as **admin@tickets.dev / Admin@12345**
to manage events.

## 🩺 Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| `P1001: Can't reach database server` on `db.<ref>.supabase.co` | Supabase's direct host is **IPv6-only**. Use the IPv4 pooler: `aws-<n>-<region>.pooler.supabase.com` with user `postgres.<project-ref>` (transaction mode, port `6543`, `?pgbouncer=true`). |
| `FATAL: (ENOTFOUND) tenant ... not found` | Wrong pooler **region**. Copy the exact pooler host from Supabase → Settings → Database → Connection string. |
| `Authentication failed` from the pooler | Username must be `postgres.<project-ref>` (not just `postgres`), and special characters in the password must be URL-encoded (`#` → `%23`). |
| `prepared statement already exists` | You are using port `5432` for runtime. Use `6543` **with** `?pgbouncer=true&connection_limit=1`. |
| `prisma migrate dev` fails creating a shadow database | Supabase blocks shadow DB creation for the `postgres` role. Use `npx prisma db push`, or run `prisma migrate diff` locally and `prisma migrate deploy` in CI. |

---

## 🔒 Production checklist

- Set a strong random `JWT_SECRET`; keep `.env` out of source control (already git-ignored).
- Use the Supabase pooler URL for `DATABASE_URL` (`?pgbouncer=true&connection_limit=1`).
- Run `prisma migrate deploy` (not `migrate dev`) in CI/CD.
- Serve the frontend build behind HTTPS and lock `CORS_ORIGIN` to your domain.
- Consider refresh tokens + short-lived access tokens for stricter security.
