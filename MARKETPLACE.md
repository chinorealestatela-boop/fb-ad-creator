# Marketplace Listing Studio

A product/listing management module for Facebook Marketplace sellers, built inside this
repo alongside the existing Ad Creator (`/`). Lives entirely under `/marketplace`.

## Why a separate module, not automated posting

Facebook Marketplace has no public API for creating or renewing listings, and Facebook's
Platform Policies prohibit automating actions on the consumer-facing site (scripted logins,
scraping, bot-driven posting). So this tool focuses on everything **around** the actual
click-to-post step: organizing products, generating optimized copy, scheduling *when* you'll
post, tracking inventory/sales, and surfacing which listings need renewal — then leaves the
final "paste into Marketplace and click Publish" action to you. If Facebook ships an approved
Marketplace API in the future, only the "publish" step needs to change; the data model
(Product → Listing → ScheduleEntry) already anticipates it.

## Stack

- Next.js App Router + TypeScript + Tailwind (same as the rest of the repo)
- Prisma + SQLite (`prisma/schema.prisma`, file at `prisma/dev.db`, gitignored) — swap the
  `datasource` provider to `postgresql` and set `DATABASE_URL` to move to Postgres with no
  code changes. Note: Prisma resolves a relative SQLite `file:` path relative to
  `prisma/schema.prisma`, not the project root — hence `DATABASE_URL="file:./dev.db"` in
  `.env`/`.env.local` (not `file:./prisma/dev.db`, which would nest a second db one level too
  deep).
- `sharp` for photo compression/resizing/EXIF-rotation on upload, local filesystem storage
  under `public/uploads/marketplace/<productId>/`
- `@anthropic-ai/sdk` (already a dependency) for the AI description generator, reusing the
  same `ANTHROPIC_API_KEY` env var as `/api/generate`

No auth layer — this is single-user/local mode per the current scope. Adding Clerk/Auth.js
later means wrapping `app/marketplace/layout.tsx` in a session check and scoping Prisma
queries by `userId`.

## Data model (`prisma/schema.prisma`)

`Product` (library item) → `Photo[]`, optional `Template`
`Product` → `Listing[]` (one product can have multiple listing drafts/history)
`Listing` → `ScheduleEntry[]`
`Template` — reusable AI guidance per category (Furniture, Electronics, ...)
`InventoryLog` — audit trail of quantity changes
`Settings` — single-row business defaults

Status enums are plain strings (not Prisma enums) for the same reason: adding a new
marketplace or status later is a data change, not a migration of an enum type. Canonical
value lists live in `app/lib/marketplace/constants.ts`.

## What's implemented (MVP)

- **Dashboard** (`/marketplace`) — counts, revenue, upcoming schedule, low inventory
- **Product Library** (`/marketplace/products`) — search/filter, create, full edit form
- **Photo Manager** (product detail page) — drag & drop, bulk upload, auto-compression
  (resize to 2048px, JPEG q85), SHA1-based duplicate detection, primary photo selection,
  low-resolution flagging
- **Templates** (`/marketplace/templates`) — category-based AI guidance (tone, prompt
  notes, default CTA)
- **AI Description Generator** — title + 2 alternatives, long description, short
  description, bullet points, keywords, CTA, all editable before saving as a draft Listing
- **Listings** (`/marketplace/listings`) — status pipeline (draft → scheduled → active →
  sold/archived), mark sold (auto-decrements product inventory + logs it), renew
  (refreshes the 7-day expiry window), "needs attention" queue for listings expiring within
  48 hours
- **Scheduler** (`/marketplace/schedule`) — list + calendar views, date/time/timezone,
  randomized posting window, pause/resume, cancel
- **Settings** (`/marketplace/settings`) — business name, default location/pickup/contact,
  shipping/pickup defaults, minimum-price rule

## What's intentionally deferred (not built yet)

- Auth/multi-user, role-based access, activity log
- Bulk tools (bulk edit/archive/duplicate), CSV/Excel/JSON import & export
- Background removal, in-app cropping (compression + dedupe + resize are implemented;
  cropping/background removal need either a client-side canvas editor or a paid ML API)
- Notification delivery (in-app "needs attention" queue exists; email/push does not)
- Full analytics (best posting times, top categories) — the dashboard covers the core KPIs
  from the aggregate data that exists today
- Cloudinary/S3 (currently local disk — fine for one server; swap `app/lib/marketplace/uploads.ts`
  for an S3 upload when deploying somewhere without persistent disk, e.g. Vercel)
- Additional marketplaces (Craigslist, OfferUp, eBay) — `Listing.marketplace` is already a
  free-text field for this, and nothing in the schema assumes Facebook-only

## Local setup

```bash
npm install
npx prisma db push       # creates prisma/dev.db from schema.prisma
npm run dev
```

Set `ANTHROPIC_API_KEY` in `.env.local` to enable the AI generator (same variable already
used by the Ad Creator's `/api/generate`).
