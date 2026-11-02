# syntax=docker/dockerfile:1
#
# One image for the whole app (ADR-001, ADR-007): Next.js standalone server plus
# a bundled migration runner. Node's major version matches .nvmrc; bump both
# together, or CI passes on a build this image cannot reproduce.

FROM node:25-alpine AS base
RUN corepack enable
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# ── Dependencies ──────────────────────────────────────────────────────────────
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

# ── Build ─────────────────────────────────────────────────────────────────────
FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm build && pnpm build:migrate

# ── Runtime ───────────────────────────────────────────────────────────────────
FROM node:25-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    MIGRATIONS_DIR=/app/migrations

RUN addgroup -S -g 1001 nodejs && adduser -S -u 1001 -G nodejs nextjs

# standalone/ holds server.js and the traced node_modules; static assets and
# public/ are not traced, so they are copied in beside it.
COPY --from=build --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=build --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=build --chown=nextjs:nodejs /app/public ./public
COPY --from=build --chown=nextjs:nodejs /app/dist/migrate.cjs ./migrate.cjs
COPY --from=build --chown=nextjs:nodejs /app/src/db/migrations ./migrations

USER nextjs
EXPOSE 3000

HEALTHCHECK --interval=10s --timeout=5s --start-period=30s --retries=5 \
  CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1

# Migrations first: a failed migration stops the container instead of serving
# against a schema the code does not expect.
CMD ["sh", "-c", "node migrate.cjs && exec node server.js"]
