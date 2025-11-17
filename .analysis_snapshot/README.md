# Weblens

Weblens is a **web evidence studio** for research teams.

It lets you:

- capture and scrape web pages into structured notes,
- collaborate on briefs in real time,
- add inline citations back to original sources, and
- publish polished, shareable reports.

Built for the **TanStack Start Hackathon 2025**.

---

## Features

- **Workspaces & docs**
  - Create workspaces for each investigation.
  - Create documents inside workspaces for briefs, memos, or reports.

- **Web scraping with Firecrawl**
  - Scrape a URL into markdown.
  - Store pages in Convex and attach them to docs.
  - Use scraped content for citations.

- **Citations & evidence**
  - Link passages in your document to scraped pages.
  - Keep a trail from every claim back to the original URL.

- **Real‑time collaboration**
  - Shared workspaces with members.
  - Presence, comments, and live updates via Convex.
  - Invite teammates by email (must have signed in at least once).

- **Publishing**
  - Publish a document to a public URL with a custom slug.
  - SEO‑friendly static page for sharing with stakeholders.

- **Monitoring & reliability (Sentry)**
  - Optional Sentry integration for production error monitoring.
  - Error boundary around the app, so crashes show a friendly fallback.

---

## Tech Stack

**Frontend & Routing**

- **TanStack Start (React)** – file‑based routing, data loading, and SSR.
- **TanStack Router + React Query** – type‑safe routing and caching.
- **Tailwind CSS v4** – utility‑first styling.

**Backend & Data**

- **Convex** – realtime database, auth, and server functions.
- **Convex Auth (Google)** – sign in with Google; workspace membership based on Convex `users` + `members` tables.

**Scraping & Evidence**

- **Firecrawl** – scraping URLs into markdown.

**Billing & Credits (Autumn)**

- **Autumn** – product & feature configuration (see `autumn.config.ts`).
- Each workspace currently gets an initial **credits** document in Convex:
  - `credits` table schema: `{ workspaceId, balance, updatedAt }`.
  - `createWorkspace` inserts a starting balance of `100`.
- **Important:** in the current hackathon build, **credits are not actually decremented** when you scrape or publish. Autumn is wired at the config + data model level, but there is **no runtime credit cutting or UI display yet**. It’s a foundation to build on, not a hard paywall.

**Hosting & Platform**

- **Netlify** – hosting, deploy previews, and production site (`https://weblens.netlify.app/`).
- **Cloudflare** – used via the provided worker entry (`src/cloudflare-worker.ts`) to support edge‑style deployment if needed.

**Observability & Tooling**

- **Sentry** – optional frontend error monitoring (via `@sentry/react` and `@sentry/vite-plugin`).
- **CodeRabbit** – used as an AI code reviewer on GitHub PRs (not an in‑app feature, but part of the dev workflow).

---

## Project Structure

Key files and directories:

- `src/routes/`
  - `index.tsx` – landing page with typewriter hero and sponsor band.
  - `app.tsx` – workspace list (dashboard).
  - `w/$workspaceId.tsx` – workspace detail: docs list, New Document, Share workspace UI, and members list.
  - Other routes for documents, publishing, etc.
- `src/router.tsx` – TanStack router setup + Convex and Sentry integration.
- `src/sentry.ts` – Sentry initialization helper.
- `src/cloudflare-worker.ts` – Cloudflare Worker entry (for alternative deployment target).
- `convex/`
  - `schema.ts` – Convex schema for workspaces, docs, comments, presence, crawl jobs, pages, citations, credits, and subscriptions.
  - `workspaces.ts` – queries/mutations for workspaces, members, and initial credits.
  - `ingest.ts` – Firecrawl integration (`scrapeUrl` action).
  - `docs.ts`, `comments.ts`, etc. – document & collaboration logic.
- `autumn.config.ts` – Autumn product & feature configuration (`free`, `pro`, `enterprise`).
- `vite.config.ts` – Vite + TanStack Start + Netlify + Sentry build config.
- `netlify.toml` – Netlify build & routing config.

---

## Local Development

### Prerequisites

- Node.js 20+
- npm (or pnpm/yarn; commands below assume `npm`)

### 1. Install dependencies

```bash
npm install
```

### 2. Environment variables

Create a `.env.local` file in the project root (or copy from `.env.example`) with at least:

```env
# Convex
VITE_CONVEX_URL=https://necessary-panda-382.convex.cloud
CONVEX_DEPLOYMENT=dev:necessary-panda-382

# Frontend site URL (for local dev)
SITE_URL=http://localhost:3000

# Google OAuth
AUTH_GOOGLE_ID=your-google-client-id.apps.googleusercontent.com
AUTH_GOOGLE_SECRET=your-google-client-secret

# Firecrawl (optional for local testing)
FIRECRAWL_API_KEY=fc-your-firecrawl-api-key

# Autumn (server-side, used by CLI / backend libs)
AUTUMN_SECRET_KEY=am_sk_your_autumn_secret

# Sentry (optional)
VITE_SENTRY_DSN=your_sentry_dsn
```

> **Note:** Do **not** commit real secrets. `.env.local` is git‑ignored.

### 3. Convex dev

In one terminal, from the project root:

```bash
npx convex dev
```

This runs Convex locally and connects it to your dev deployment.

### 4. Web dev server

In another terminal:

```bash
npm run dev:web
```

Then open:

- `http://localhost:3000/` – landing page
- `http://localhost:3000/app` – dashboard (after signing in)

Alternatively, the root `npm run dev` script will start Convex dev (once) and the web dev server together:

```bash
npm run dev
```

---

## Production Deployment (Netlify + Convex)

### Netlify

`netlify.toml` is already configured for TanStack Start:

```toml
[build]
  command = "npm run build"
  publish = "dist/client"

[build.environment]
  NODE_VERSION = "20"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

In the Netlify UI:

1. Create a new site from this GitHub repo.
2. Build command: `npm run build`.
3. Publish directory: `dist/client`.
4. Environment variables (example):

   ```env
   VITE_CONVEX_URL=https://necessary-panda-382.convex.cloud
   AUTH_GOOGLE_ID=... (from Google Cloud)
   AUTH_GOOGLE_SECRET=...
   FIRECRAWL_API_KEY=...
   VITE_SENTRY_DSN=... (optional)
   ```

Netlify will build and serve the app at something like `https://weblens.netlify.app/`.

### Convex (production env)

On your machine, configure Convex env vars for production (using your production deployment selector):

```bash
npx convex env set SITE_URL https://weblens.netlify.app
```

Convex uses `SITE_URL` and its own `CONVEX_SITE_URL` internally for auth redirects.

---

## Sentry Integration

Sentry is fully wired but **optional** – it only activates if `VITE_SENTRY_DSN` is set.

- `src/sentry.ts` initializes Sentry on the client:
  - Uses `VITE_SENTRY_DSN` from `import.meta.env`.
  - Adds `browserTracingIntegration`.
- `src/router.tsx` wraps the entire app with `Sentry.ErrorBoundary` when DSN is present.
- `vite.config.ts` integrates `@sentry/vite-plugin` when `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, and `SENTRY_PROJECT` are set for sourcemap upload (optional).

For the hackathon, it is enough to set `VITE_SENTRY_DSN` and show that errors are captured in Sentry.

---

## Autumn Integration Status

Autumn is present and configured, but **intentionally lightweight** for this build:

- `autumn.config.ts` defines features and products:
  - Features: `scrapes`, `publishes`.
  - Products: `free`, `pro`, `enterprise` with monthly included usage and prices.
- `convex/schema.ts` defines `credits` and `subscriptions` tables.
- `convex/workspaces.ts` seeds each new workspace with a `credits` row of `balance: 100`.

What is **not** implemented yet:

- No Convex function currently decrements `credits.balance` when you scrape or publish.
- The UI does not show remaining credits or plan status.
- There is no checkout/paywall flow wired to Autumn yet.

So Autumn is currently used to:

- Model pricing and usage limits in code.
- Seed a starting credits balance per workspace.

…but **not** to enforce limits or charge users in this hackathon version.

This is still worth mentioning to judges as a clear path to production‑ready billing:

- "We already model credits per workspace in Convex and define features/plans in Autumn. The next step after the hackathon would be to deduct credits on each scrape/publish and show remaining credits in the UI."

---

## Development Workflow & Tooling

- **CodeRabbit** – used on GitHub PRs for automated AI code reviews.
- **ESLint + Prettier** – linting and formatting via `npm run lint` and `npm run format`.
- **TypeScript strict mode** – `strict: true` in `tsconfig.json`.

---

## Demo Script (suggested)

1. **Landing page**
   - Open `https://weblens.netlify.app/`.
   - Show the typewriter hero and the "Powered by Modern Tech" section with TanStack, Convex, Firecrawl, Autumn, Cloudflare, Netlify, Sentry.

2. **Sign in & workspaces**
   - Click "Sign in with Google".
   - Land in `/app`, show workspace list.
   - Create a new workspace.

3. **Docs & scraping**
   - Open the workspace.
   - Create a new document.
   - Trigger a scrape of a real URL and show the markdown appearing.

4. **Collaboration**
   - Show the workspace members list and Share modal.
   - Invite a teammate by email who has already signed in once.

5. **Publishing**
   - Publish the document and open the public slug.

6. **Sentry (optional)**
   - Use a temporary button or dev tool to throw an error.
   - Show that Sentry captures it in the dashboard.

7. **Talk about Autumn**
   - Explain that each workspace gets credits and a plan in Autumn, ready to be enforced post‑hackathon.

---

## License

This project is for the TanStack Start Hackathon 2025. License terms can be adjusted as needed (MIT or similar).
