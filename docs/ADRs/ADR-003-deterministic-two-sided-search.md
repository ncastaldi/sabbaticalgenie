# ADR-003: Deterministic two-sided search in Postgres; opt-in matching deferred

**Status**: Accepted
**Date**: 2026-10-28

## Context

Search is the core of the product. Employers search for candidates who can cover a specific window, and candidates search for cover roles. The founding constraint is that the platform does not score candidates with a black box and never auto-rejects anyone: hiring managers need context, not a percentage.

"Modern" search on this stack is hybrid search in Postgres: hard filters, keyword ranking, typo tolerance, and semantic matching through vector embeddings (pgvector), merged with reciprocal rank fusion. The first three are deterministic. Semantic matching is a machine-learning model, which makes the order of results hard to explain, and it would add an embedding vendor (or a self-hosted model) that receives candidate data.

## Decision

**MVP: both sides search, deterministically.**

- **Hard filters**: availability overlaps the coverage window (`daterange` and `&&`, indexed with GiST; `btree_gist` lets one index combine a range with other columns), location within a distance, work arrangement.
- **Keyword relevance**: Postgres built-in full-text search with `ts_rank_cd`.
- **Typo tolerance**: `pg_trgm` trigram similarity.
- **Synonyms through a skills taxonomy**: skills are normalized to taxonomy IDs (e.g. ESCO or O*NET; the specific taxonomy is chosen with the first data model), so "compensation analyst" and "payroll specialist" can share tags without a model.
- **Results show plain facts** ("available for the full window", "4 of 5 required skills"), and the searcher can re-sort by any single factor.
- All of it runs on the stock Postgres image; `pg_trgm` and `btree_gist` are enabled by the first migration.

**Later: an opt-in "matching" feature**, built behind a Flipt flag (ADR-008) and preceded by its own ADR. That ADR decides who opts in (candidates, employers, or both), what each side sees, and whether semantic search (pgvector) is used. The data model leaves room for it: taxonomy IDs now, and an embedding column can be added later without reshaping anything.

**These stay non-negotiable even after matching ships:** no candidate is ever auto-rejected, and no hidden score is ever shown to employers.

## Alternatives considered

- **BM25 via ParadeDB `pg_search`.** Better ranking than `ts_rank_cd`, but requires ParadeDB's Postgres image and ties upgrades to its release schedule. Kept as the upgrade path if built-in ranking proves insufficient.
- **A dedicated search engine (Meilisearch, Typesense, Elasticsearch).** Another service to run on the NAS and keep in sync. Revisit only if Postgres stops being enough.
- **Hybrid search with pgvector from day one.** Rejected for the MVP: it conflicts with explainable ordering, adds a vendor or a heavy model, and the matching question deserves its own decision.

## Consequences

- Every ranking decision can be explained to the person searching.
- Synonym coverage depends on the taxonomy's quality, not on a model.
- The matching ADR has to be written before any model-assisted ranking reaches users.
