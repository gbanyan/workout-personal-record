# Workout Personal Record

## What This Is

A bilingual (繁體中文 / English) workout logging application for tracking gym exercises, sets, reps, and weights. Built as a responsive web app for use at the gym on mobile and reviewing history on desktop. Designed as a personal project with potential to grow into a product with authentication.

## Core Value

Users can quickly log what they did at the gym and see their progress over time — the app must make recording a workout fast and frictionless.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Log workouts with exercises, sets, reps, weight, and date
- [ ] Pre-loaded exercise dataset (~50-100 common exercises) with canonical names, aliases, muscle groups, and equipment
- [ ] Custom exercise creation by user
- [ ] View workout history (what I did on which day)
- [ ] Personal record detection and highlights
- [ ] Basic progress/volume charts
- [ ] Bilingual UI (繁體中文 / English) with user toggle
- [ ] Responsive design — mobile-first input, desktop-friendly review
- [ ] Authentication (simple, for future multi-user)

### Out of Scope

- Computer vision / AI pose detection — future extension, not v1
- Workout templates / routine planning — v2 feature
- Social features (sharing, leaderboards) — not a priority
- Native mobile app — web-first, PWA if needed
- Real-time collaboration — personal use
- Advanced analytics (periodization, fatigue tracking) — v2+

## Context

- Exercise naming follows established exercise science conventions (e.g., NSCA, ACSM terminology)
- Each exercise has a canonical internal name, multiple user-facing aliases (e.g., "Bench Press" / "臥推" / "Flat Bench"), and optional reference source
- UI display names are never used as database primary keys — UUIDs or auto-increment IDs instead
- SQLite is used server-side only (via API Routes or Server Actions) — no client-side DB access
- The exercise dataset should be extensible: users can add custom exercises that follow the same schema as pre-loaded ones
- Future AI integration point: the data model should allow attaching metadata (e.g., form notes, video refs) to exercises without schema changes

## Constraints

- **Tech stack**: Next.js App Router + SQLite (server-side) — chosen for simplicity and zero-cost hosting potential
- **Deployment**: Should run on a single server or serverless (Vercel with SQLite via Turso/LiteFS, or self-hosted)
- **Complexity**: Personal project — prefer simple, clear, maintainable code over enterprise patterns
- **Data model**: Exercise canonical names and IDs must be stable (aliases can change, canonical name is the source of truth)

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Next.js App Router | Modern React patterns, server components for DB access | — Pending |
| SQLite over Postgres | Simplicity, zero config, good enough for personal/small-scale | — Pending |
| Canonical name + aliases model | Separates internal identity from display, supports i18n naturally | — Pending |
| UUIDs/auto-increment for PKs | Display names change; IDs must be stable | — Pending |
| Bilingual from day one | Avoids i18n retrofit pain later | — Pending |

---
*Last updated: 2026-02-13 after initialization*
