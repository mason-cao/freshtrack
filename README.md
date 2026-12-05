# FreshTrack

**Reduce food waste. Save money. Track what matters.**

FreshTrack is a pantry management dashboard that helps you track food freshness, get alerts before items expire, discover recipes to use expiring ingredients, and visualize waste patterns over time.

**Live app:** https://myfreshtrack.app

## The Problem

USDA estimates that 30–40% of the U.S. food supply goes uneaten. EPA's 2025 estimate puts the annual cost at about $2,913 for a household of four. One preventable cause is simple: food is forgotten until it is no longer usable. FreshTrack focuses on that narrow household feedback loop.

Food loss and waste also account for an estimated 8–10% of global greenhouse-gas emissions. EPA estimates that food waste is responsible for 58% of fugitive methane emissions from U.S. municipal solid-waste landfills. Throwing food away also discards the water, land, and energy used to produce it.

Sources: [USDA food-waste FAQ](https://www.usda.gov/node/27287), [EPA consumer cost estimate](https://www.epa.gov/land-research/estimating-cost-food-waste-american-consumers), [EPA food-waste basics](https://www.epa.gov/sustainable-management-food/sustainable-management-food-basics), and [EPA landfill methane research](https://www.epa.gov/land-research/quantifying-methane-emissions-landfilled-food-waste).

## Features

- **Freshness Dashboard** - Overview of active pantry items, urgency metrics, and the next recipe to try
- **Expiration Alerts** - Prominent warnings for items expiring within 2 days
- **Reminder Emails** - A morning email (at most one a day) when items expire within 2 days, with a recipe that uses them; on by default, with one-click unsubscribe and a Settings toggle
- **Pantry Management** - Add, search, filter, sort, and track inventory by quantity, unit, purchase date, expiration date, and estimated cost
- **Barcode Scanning** - Scan a product barcode to look up supported product details through Open Food Facts (with a UPCitemdb name fallback), then review the category-based freshness suggestion; manual entry remains available
- **Recipe Suggestions** - "Use It Up" recipes that match ingredients expiring within 5 days
- **Recipe Dive** - Search and filter a catalog of recipes (imported from TheMealDB), ranked by how many of your expiring ingredients each one uses
- **Consume/Waste Logging** - Mark items as used or wasted, log outcomes, and undo recent actions
- **Statistics & Charts** - Monthly consumed-versus-wasted trends, waste rates, and estimated saved-versus-wasted value
- **Google Sign-In** - Auth.js-powered Google OAuth gate for the application

## Current Scope Notes

- Google is the only configured sign-in provider.
- Production runs on Railway with Railway Postgres.
- Local development uses PostgreSQL through `DATABASE_URL`.
- Pantry, recipe, and waste rows are scoped per authenticated user.
- Built-in categories and starter recipes are global seed data.
- PWA assets, a web app manifest, `/privacy`, and `/terms` are present.

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 16 App Router |
| Language | TypeScript |
| Runtime | React 19 |
| Authentication | Auth.js / NextAuth v5 beta with Google OAuth |
| Database | PostgreSQL on Railway via `postgres` and Drizzle ORM |
| ORM | Drizzle ORM |
| Styling | Tailwind CSS v4 |
| UI Components | Radix UI primitives |
| Charts | Recharts |
| Motion | Framer Motion |
| Icons | Lucide React |
| Error reporting | Sentry (`@sentry/nextjs`), production only |

## Getting Started

### Prerequisites

- Node.js 22.x and npm
- PostgreSQL, either local or Railway-hosted
- Google OAuth credentials for local sign-in

### Installation

```bash
# Clone the repository
git clone <repo-url>
cd freshtrack

# Install dependencies
npm install

# Create local environment config
cp .env.example .env.local
```

Fill in `.env.local`:

```bash
DATABASE_URL=postgres://postgres:postgres@localhost:5432/freshtrack
AUTH_SECRET=<generate with: openssl rand -base64 32>
AUTH_URL=http://localhost:3000
GOOGLE_CLIENT_ID=<google-oauth-client-id>
GOOGLE_CLIENT_SECRET=<google-oauth-client-secret>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
# Optional: total Postgres connections per app process (default 5, maximum 20)
DATABASE_POOL_MAX=5
```

For Google OAuth local development, add these callback settings to a Google OAuth web client:

```text
Authorized JavaScript origin: http://localhost:3000
Authorized redirect URI: http://localhost:3000/api/auth/callback/google
```

If you do not already have Postgres running, start one in Docker. If port 5432 is taken, map another host port (for example `127.0.0.1:5433:5432`) and use that port in `DATABASE_URL`:

```bash
docker run -d --name freshtrack-db --restart unless-stopped \
  -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=freshtrack \
  -p 127.0.0.1:5432:5432 -v freshtrack-pgdata:/var/lib/postgresql/data \
  postgres:17-alpine
```

Then prepare the local database and start the app. The `db:*` scripts read `DATABASE_URL` from `.env.local` outside production; a `DATABASE_URL` set in the shell takes precedence.

```bash
# Run database migrations
npm run db:migrate

# Seed the database with sample categories, items, recipes, and waste logs
# (destructive: clears the target database first)
ALLOW_DESTRUCTIVE_SEED=1 npm run db:seed

# Optional: import the full recipe catalog from TheMealDB
npm run db:import:recipes

# Start the development server
npm run dev
```

The app will be available at **http://localhost:3000** and will redirect unauthenticated users to **/login**.

### Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server with Turbopack |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Type-check the project |
| `npm run test` | Run Vitest tests |
| `npm run icons:generate` | Regenerate PWA icon PNGs |
| `npm run db:seed` | Seed local dev database with sample data |
| `npm run db:seed:categories` | Seed production-safe global categories only |
| `npm run db:seed:recipes` | Seed production-safe global starter recipes only |
| `npm run db:import:recipes` | Import the global recipe catalog from TheMealDB (idempotent, production-safe) |
| `npm run db:generate` | Generate new migrations from schema |
| `npm run db:migrate` | Run pending migrations |

## Deployment

FreshTrack deploys as an installable PWA on Railway with Railway Postgres as the managed database.

Production URL: https://myfreshtrack.app (custom domain on the Railway app service)

### Environment Variables

See `.env.example` for the full template. Required in production:

- `DATABASE_URL` - Railway Postgres connection string
- `AUTH_SECRET` - generate with `openssl rand -base64 32`
- `AUTH_URL` - deployed origin, for example `https://myfreshtrack.app`
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` - Google Cloud OAuth credentials
- `NEXT_PUBLIC_SITE_URL` - canonical public origin used for metadata and same-origin checks
- `DATABASE_POOL_MAX` - optional per-process Postgres pool cap; defaults to `5` and is capped at `20`
- `RESEND_API_KEY` - Resend API key for reminder emails
- `EMAIL_FROM` - optional sender, defaults to `FreshTrack <reminders@myfreshtrack.app>`; must be on a domain verified in Resend
- `REMINDER_SCHEDULER` - optional; `off` stops the in-process reminder scheduler

### Deploy Steps

1. Create a Railway project linked to this repo.
2. Add a Railway Postgres service.
3. Add the production environment variables in the Railway app service.
4. Take or confirm a restorable database backup, then run migrations against production: `DATABASE_URL=... npm run db:migrate`
5. Seed global categories: `DATABASE_URL=... npm run db:seed:categories`
6. Seed global starter recipes: `DATABASE_URL=... npm run db:seed:recipes`
7. Import the recipe catalog: `DATABASE_URL=... npm run db:import:recipes`
8. Deploy the app service from Railway and verify `/`, `/login`, authentication, pantry mutations, recipe search, stats, and the security headers before directing traffic to it.
9. Configure Google OAuth with:
   - Authorized origin: your public app URL (for example `https://myfreshtrack.app`)
   - Redirect URI: `<your public app URL>/api/auth/callback/google`
   - Privacy policy: `<your public app URL>/privacy`
   - Terms: `<your public app URL>/terms`

Do not run `npm run db:seed` against production. That command creates a local dev user and demo pantry data. It is guarded: it refuses when `NODE_ENV=production` or when `DATABASE_URL` points anywhere other than this machine (`localhost`, `127.0.0.1`, or `::1`), and it only runs with:

```bash
ALLOW_DESTRUCTIVE_SEED=1 npm run db:seed
```

### Reminder emails

The production server runs an in-process scheduler (`src/instrumentation.ts`) every 15 minutes. Each run emails users whose local time is between 8am and 9pm, who have not had a reminder that local day, and who have active items expiring today through 2 days out. Each send is claimed in the database first (`users.last_reminder_on`), so restarts and multiple instances cannot double-send; retryable Resend failures release the claim for the next run. Time zones come from the browser; until one is reported, `America/New_York` is used. Recipe matching uses the same saved zone to decide which items are expiring "today".

Emails include `List-Unsubscribe` one-click headers pointing at `/api/reminders/unsubscribe`, signed with `AUTH_SECRET`, plus a link to the `/unsubscribe` confirmation page. Users can also toggle reminders at `/settings`.

### Error reporting

Production errors go to Sentry: server render and route handler errors through `onRequestError` in `src/instrumentation.ts`, browser errors through `src/instrumentation-client.ts`, and failed reminder runs or sends from the scheduler. The DSN lives in `src/lib/sentry.ts`, and its ingest origin is allowed in the CSP's `connect-src`. Reporting is disabled outside production. Stack traces are minified until source map upload is set up with a `SENTRY_AUTH_TOKEN`.

### Database backups

`.github/workflows/db-backup.yml` dumps the production database nightly (or on demand from the Actions tab), encrypts the dump with AES-256 using `BACKUP_PASSPHRASE`, checks that it decrypts to a readable archive, and keeps it as a workflow artifact for 30 days. This repository is public, so anyone signed in to GitHub can download the artifacts; only the passphrase protects them.

Repository secrets:

- `BACKUP_DATABASE_URL` - the Railway Postgres public connection string (`DATABASE_PUBLIC_URL` on the Postgres service)
- `BACKUP_PASSPHRASE` - at least 32 characters, for example from `openssl rand -base64 32`. Keep it in a password manager: without it the backups cannot be restored.

To restore, test into a new database before touching production:

```bash
gh run list --workflow db-backup.yml                  # find a successful run
gh run download <run-id>                              # downloads <name>.dump.gpg
gpg --decrypt <name>.dump.gpg > freshtrack.dump       # prompts for BACKUP_PASSPHRASE
pg_restore --no-owner --no-privileges --dbname "$TARGET_DATABASE_URL" freshtrack.dump
```

Use a `pg_restore` at least as new as the server version the backup run logs. GitHub pauses scheduled workflows after 60 days without repository activity; re-enable it from the Actions tab if that happens.

## Scope

### v1

- Google sign-in
- Per-user pantry, recipe, and waste tracking
- Barcode scanning for quick item entry
- Global built-in categories and an imported recipe catalog with search, filters, and expiring-ingredient ranking
- Installable PWA manifest and icons
- Public privacy policy and terms pages
- Railway deployment with Railway Postgres
- Custom domain (myfreshtrack.app)

### Planned

- Email and password auth
- Push notifications for expiring items
- Household or shared pantry support
- Offline mode with a service worker
- Per-user custom categories

## Architecture

```text
src/
├── app/              # Next.js App Router pages & API routes
│   ├── (public)/     # Cacheable marketing/guides/legal pages plus sign-in
│   ├── (protected)/  # Authenticated dashboard, pantry, recipes, stats, settings, admin
│   └── api/          # REST API endpoints and Auth.js route handler
├── components/       # React components
│   ├── ui/           # Base UI components (button, dialog, search input, ...)
│   ├── layout/       # App shell, navigation, FAB, install prompt, analytics tracker
│   ├── dashboard/    # Dashboard sections
│   ├── pantry/       # Pantry list, item dialogs, barcode scanner, undo toast
│   ├── recipes/      # Recipe cards, detail dialog, search bar
│   ├── stats/        # Charts
│   ├── settings/     # Reminder settings
│   ├── admin/        # Private analytics sections
│   ├── landing/      # Marketing page sections
│   ├── foods/        # Food guide sections
│   └── shared/       # Pieces used by several public pages
├── hooks/            # Data-loading and form hooks
├── db/               # Database layer
│   ├── schema.ts     # Drizzle ORM schema
│   ├── index.ts      # Postgres database connection
│   ├── items.ts      # Pantry item transactions
│   ├── recipes.ts    # Recipe search, expiring-item matching, suggestions
│   ├── reminders.ts  # Reminder email run
│   ├── seed.ts       # Local dev seed script with realistic data
│   ├── seed-categories.ts # Production-safe global category seed
│   └── seed-recipes.ts # Production-safe global recipe seed
├── lib/              # Shared logic: validation, dates, matching, session and API guards
└── types/            # NextAuth type augmentation
```

The active Drizzle schema includes pantry tables (`categories`, `items`), recipe tables (`recipes`, `recipe_ingredients`), waste tracking (`waste_log`), and Auth.js tables (`users`, `accounts`, `sessions`, `verification_tokens`).

Local development uses the `DATABASE_URL` in `.env.local`, usually a local Postgres database or a Railway-provided development connection string. Production uses Railway Postgres through the same Drizzle Postgres driver.

## API Endpoints

Most application routes are protected by middleware and require an authenticated session. Auth routes and the login route are public.

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | `/api/auth/[...nextauth]` | Auth.js route handler |
| GET | `/api/items` | List active pantry items |
| GET | `/api/items?status=consumed` | List items by status: `active`, `consumed`, or `wasted` |
| POST | `/api/items` | Add a new active item |
| PATCH | `/api/items/:id` | Update an item |
| DELETE | `/api/items/:id` | Remove an item |
| POST | `/api/items/:id/consume` | Mark an active item as consumed and log it |
| POST | `/api/items/:id/waste` | Mark an active item as wasted and log it |
| POST | `/api/items/:id/restore` | Restore a consumed/wasted item to active and remove the latest matching log |
| GET | `/api/categories` | List food categories |
| GET | `/api/products/:barcode` | Look up a product by barcode (Open Food Facts, with a UPCitemdb name fallback) for add-item prefill |
| GET | `/api/recipes` | List recipes with ingredients; supports `search`, `cuisine`, `category`, `maxMinutes`, `sort`, and `offset`, and annotates each with expiring-ingredient matches |
| GET | `/api/recipes/suggestions` | Recipes using active items expiring within 5 days, best match first; `limit` caps the count |
| GET | `/api/stats` | Waste and consumption statistics |
| PATCH | `/api/account/settings` | Update reminder emails on/off and the browser time zone |
| POST | `/api/reminders/unsubscribe?token=` | One-click unsubscribe from reminder emails (public; signed token) |
