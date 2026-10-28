# App routes

The Next.js App Router: every page, layout and route handler in SabbaticalGenie. A folder here is a URL segment; a folder in parentheses is a route group, which organizes files without appearing in the URL.

Next.js 16 differs from what most training data describes. Before writing routing, caching or data-fetching code, read the bundled guide in `node_modules/next/dist/docs/` (see `AGENTS.md`).

## What belongs here

- `(public)/`: pages anyone can reach without signing in, which search engines must be able to index. That covers the landing page, public cover-role listings and marketing pages. They render on the server, so a crawler gets complete HTML.
- `(employer)/` and `(candidate)/`: the signed-in experience for each side of the marketplace (not yet created).
- `admin/`: the admin portal, modeled on the jobsquatch admin dashboard (ADR-009; not yet created).
- `api/`: route handlers, not pages. Today: `api/health` (liveness plus a database round trip, used by the Docker `HEALTHCHECK`) and `api/auth/[...all]` (Better Auth's endpoints: magic-link verification, sign-out and session reads, ADR-019). Later: the Stripe webhook.
- `layout.tsx`, `globals.css`: the root layout and global styles.

## What does not belong here

- Business logic: searching, posting, matching or billing rules. Those live in `src/server/`. A route file reads input, calls `src/server/`, and renders the result.
- Database queries. Those go through `src/server/` to `src/db/`, never straight from a page.
- A public API. The MVP has none: route handlers here serve this app, the health check and webhooks. A public API needs its own ADR and its own `docs/api/` folder.

## Conventions

- **Cache Components is on** (`next.config.ts`). A page or GET handler is prerendered at build time unless it reads request data (`cookies()`, `headers()`, `searchParams`) or calls `await connection()`. Anything that must be fresh per request (for example `api/health`) has to opt out explicitly, or it ships a frozen build-time answer.
- **Public pages stay crawlable.** Anything under `(public)/` must render its meaningful content on the server. Don't hide a listing behind client-only fetching.
- **Never reveal why someone is on leave** (ADR-005). No page, metadata or URL may state or imply the reason for a leave.
- **Follow the design system** ([`docs/design-system/README.md`](../../docs/design-system/README.md)) for every page and component: its tokens for color, type, spacing and radius, and its content rules for copy. Search results are sortable rows, never cards with scores.
- Files are kebab-case; React components inside them are PascalCase.
