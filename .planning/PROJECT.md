# Workout Personal Record

## What This Is

A bilingual (繁體中文 / English) workout logging application for tracking gym exercises, sets, reps, and weights. Built as a responsive web app with authentication, fast mobile-first logging, automatic PR detection, progress visualization, custom exercises, and CSV data export.

## Core Value

Users can quickly log what they did at the gym and see their progress over time — the app must make recording a workout fast and frictionless.

## Requirements

### Validated

- ✓ Log workouts with exercises, sets, reps, weight, and date — v1.0
- ✓ Pre-loaded exercise dataset (50 common exercises) with canonical names, bilingual aliases, muscle groups, and equipment — v1.0
- ✓ Custom exercise creation by user — v1.0
- ✓ View workout history (what I did on which day) — v1.0
- ✓ Personal record detection and highlights — v1.0
- ✓ Weight progression and volume trend charts — v1.0
- ✓ Bilingual UI (繁體中文 / English) with user toggle — v1.0
- ✓ Responsive design — mobile-first input, desktop-friendly review — v1.0
- ✓ Authentication with email/password and persistent sessions — v1.0
- ✓ Export workout history as CSV — v1.0

### Active

(None — next milestone requirements TBD via `/gsd:new-milestone`)

### Out of Scope

- Computer vision / AI pose detection — future extension, not v1
- Workout templates / routine planning — v2 feature
- Social features (sharing, leaderboards) — not a priority
- Native mobile app — web-first, PWA if needed
- Real-time collaboration — personal use
- Advanced analytics (periodization, fatigue tracking) — v2+
- Nutrition / macro tracking — different domain; excellent dedicated apps exist
- AI workout generator — liability concerns
- Gamification (XP, badges, levels) — real PRs are the gamification
- Video exercise demos — expensive storage, liability risk
- Offline support — server-first architecture tradeoff, revisit as PWA in v2+

## Context

Shipped v1.0 with 14,636 LOC TypeScript across 56 code files.

**Tech stack:** Next.js 16 (Turbopack) + React 19 + TypeScript 5.9 + Drizzle ORM + better-sqlite3 (WAL mode) + Better Auth + next-intl + Recharts + PapaParse + Tailwind CSS v4

**Architecture:**
- Server Components for data fetching, Client Components for interactivity
- Server Actions with Zod validation for all mutations
- SQL window functions for efficient single-pass PR detection
- URL-based search params for shareable/bookmarkable state
- Deterministic exercise IDs for idempotent seeding

**Known tech debt:**
- Phase 02 missing formal VERIFICATION.md (verified via summaries and downstream phases)
- `deleteSet` Server Action exported but no UI button (designed for future use)

## Constraints

- **Tech stack**: Next.js App Router + SQLite (server-side) — chosen for simplicity and zero-cost hosting potential
- **Deployment**: Should run on a single server or serverless (Vercel with SQLite via Turso/LiteFS, or self-hosted)
- **Complexity**: Personal project — prefer simple, clear, maintainable code over enterprise patterns
- **Data model**: Exercise canonical names and IDs must be stable (aliases can change, canonical name is the source of truth)

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Next.js 16 App Router | Modern React patterns, server components for DB access | ✓ Good — Server/Client component split works well |
| SQLite + better-sqlite3 | Simplicity, zero config, good enough for personal/small-scale | ✓ Good — WAL mode, FK enforcement, fast queries |
| Drizzle ORM | Type-safe queries, lightweight | ✓ Good — Clean schema definition, efficient joins |
| Better Auth | Email/password with HTTP-only cookies | ✓ Good — Persistent sessions, protected routes |
| Canonical name + aliases model | Separates internal identity from display, supports i18n | ✓ Good — Bilingual search and display work cleanly |
| Deterministic exercise IDs | Canonical name pattern for idempotent seeding | ✓ Good — Seed script is safe to re-run |
| next-intl for i18n | Mature library, App Router support | ✓ Good — EN/zh-TW toggle seamless |
| zh-TW as default locale | Primary audience is Traditional Chinese | ✓ Good — Correct for target users |
| SQL window functions for PRs | Single-pass MAX(weight) OVER PARTITION BY | ✓ Good — Efficient, no N+1 queries |
| Recharts for visualization | React-native charting, LineChart + AreaChart | ✓ Good — Clean integration with Server Components |
| PapaParse for CSV export | Client-side generation avoids server memory | ✓ Good — Fast, correct CSV output |
| Composite unique constraint | (userId, canonicalName) for custom exercises | ✓ Good — Per-user uniqueness without global conflicts |
| URL search params for state | Server re-render for fresh data, shareable URLs | ✓ Good — Bookmarkable, works with back button |

---
*Last updated: 2026-02-14 after v1.0 milestone*
