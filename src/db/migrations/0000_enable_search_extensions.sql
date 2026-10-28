-- Extensions the deterministic search depends on (ADR-003). Hand-written:
-- Drizzle's schema cannot declare an extension, so drizzle-kit would never
-- generate this. Both ship with stock Postgres (contrib), so no custom image.
--
-- pg_trgm:    trigram similarity, for typo-tolerant skill and title matching.
-- btree_gist: lets one GiST index combine an equality column with a date range,
--             for "available during this coverage window" overlap queries.
CREATE EXTENSION IF NOT EXISTS pg_trgm;
--> statement-breakpoint
CREATE EXTENSION IF NOT EXISTS btree_gist;
