/**
 * Drizzle schema: every table, as TypeScript. `pnpm db:generate` diffs this
 * file against src/db/migrations/ and writes the next migration.
 *
 * Empty until the first data model lands. The extensions search needs
 * (pg_trgm, btree_gist) are enabled by the first, hand-written migration,
 * since Drizzle's schema has no way to declare an extension.
 *
 * Never add a column for an SSN, a medical detail, or the reason someone is on
 * leave (ADR-005). src/db/README.md explains why.
 */
export {};
