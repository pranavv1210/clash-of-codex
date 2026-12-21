# Phase 3 — Repository to Living City

## Data flow

1. An authenticated user selects a GitHub repository. The selection is stored under the user's database identity.
2. The server decrypts that user's GitHub access token and fetches repository metadata, default-branch commit, language byte counts, and the recursive Git tree.
3. Generated/vendor/build directories and common lockfiles are excluded from the navigable scan.
4. The scan is normalized into repository metadata, language stats, top-level districts, and a sorted file-path index.
5. The normalized snapshot is upserted into `repository_city_scans`, protected by row-level security and transaction-local `app.user_id`.
6. The city route restores the saved snapshot. The explicit Rescan action refreshes it from GitHub and replaces the tenant's latest snapshot.
7. The client maps the saved repository structure deterministically into the existing floating-island Three.js art system. District islands, themed buildings, and seeded layouts are derived from the repository's full name and folder data. Selecting a district/building opens the corresponding file explorer filter.

## Persistence and security

- The scan snapshot is keyed by the user's ID and selected repository ID.
- RLS restricts reads and writes to the current transaction's `app.user_id`.
- The scan endpoint requires the existing same-origin CSRF protection and authenticated session.
- Rescans are rate-limited per user, repository, and client IP.
- The GitHub token remains server-side and encrypted; no token or file contents are sent to the client.
- Only file path, extension, and GitHub-reported blob size are indexed. Repository source contents are not downloaded or stored.
- GitHub's truncated tree flag is retained and surfaced so partial scans are not presented as complete.

## Known boundaries

The current city is a deterministic structural map, not a full source-code semantic graph. Each visible district building is seeded from a scanned file path (the scene shows up to nine file buildings per district for performance); all indexed paths remain available through the file explorer. Codex execution, agent dispatch, commit-driven live events, and code contents are not part of Phase 3 and remain unavailable unless a later backend feature implements them.

## Migration

The deployment migration runner applies Phase 1 schema first, then `202612210001_phase3_city_scans.sql`. If `DATABASE_URL` is absent, migration execution is intentionally skipped for local static build checks.
