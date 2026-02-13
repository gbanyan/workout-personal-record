# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-13)

**Core value:** Users can quickly log what they did at the gym and see their progress over time — the app must make recording a workout fast and frictionless.
**Current focus:** Phase 4 in progress (Progress Tracking)

## Current Position

Phase: 4 of 5 (Progress Tracking)
Plan: 1 of 2 in current phase
Status: In progress
Last activity: 2026-02-13 — Completed progress queries with PR detection using SQL window functions

Progress: [██████░░░░] 60% (3/5 phases complete, 1 plan into Phase 4)

## Performance Metrics

**Velocity:**
- Total plans completed: 8
- Average duration: 16 minutes
- Total execution time: 2.2 hours

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01-foundation | 3 | 27m | 9m |
| 02-exercise-database | 2 | 55m | 27.5m |
| 03-core-logging | 2 | 6m | 3m |
| 04-progress-tracking | 1 | 33m | 33m |

**Recent Trend:**
- Last 5 plans: 02-02 (52m), 03-01 (2m), 03-02 (4m), 04-01 (33m)
- Trend: Data layer tasks with complex queries take longer than simple CRUD

*Updated after each plan completion*

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- Roadmap: 5-phase structure derived from requirement categories with natural dependencies
- Phase 1 prioritizes database schema correctness (exercise normalization, WAL mode, i18n) per research recommendations
- 01-01: Initialize database schema directly with better-sqlite3 instead of using drizzle-kit push (interactive confirmation blocks automation)
- 01-02: Use manual SQLite script for Better Auth tables instead of Better Auth CLI (server-only import conflict)
- 01-02: Traditional Chinese (zh-TW) as default locale for primary audience
- 01-03: Better Auth tables must be in Drizzle schema for drizzle adapter to find them
- 01-03: Auth client should use relative URLs (no hardcoded baseURL) for remote access compatibility
- 01-03: package.json needs "type": "module" for Next.js 16 ESM compatibility
- 02-01: Deterministic ID generation for exercises using canonical name pattern for idempotent seeding
- 02-01: Standalone db connection in seed script to avoid server-only import conflicts
- 02-01: Subquery pattern for search separates alias matching from locale display name resolution
- 02-02: URL-based search params trigger server re-render for fresh data (shareable, bookmarkable)
- 02-02: 300ms debounce prevents excessive server requests during typing
- 02-02: Server Component + Client Component split for optimal Next.js 16 pattern
- 04-01: SQL window functions (MAX OVER PARTITION BY) for efficient PR detection in single-pass query
- 04-01: Tunable time ranges for progression (default 6mo) and volume (default 3mo) with parameter overrides
- 04-01: Optional exercise filtering in volume trend supports both total and per-exercise tracking

### Pending Todos

None yet.

### Blockers/Concerns

None.

## Session Continuity

Last session: 2026-02-13
Stopped at: Completed 04-progress-tracking-01-PLAN.md
Resume file: .planning/phases/04-progress-tracking/04-01-SUMMARY.md
Next action: Continue Phase 04 with 04-02 (Progress UI)

---
*State initialized: 2026-02-13*
