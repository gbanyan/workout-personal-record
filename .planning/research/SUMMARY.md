# Project Research Summary

**Project:** Workout Personal Record Tracker
**Domain:** Bilingual Fitness/Workout Tracking Application
**Researched:** 2026-02-13
**Confidence:** HIGH

## Executive Summary

This is a personal workout tracking application focused on progressive overload and personal record (PR) tracking with bilingual support (繁體中文/English). Research shows this domain is well-established with clear patterns: exercise-by-exercise logging, automatic PR detection, and visual progress tracking are table stakes. The recommended approach is a server-first Next.js 16 application with SQLite for local development (migrating to Turso for production), Drizzle ORM for type-safe queries, and Better Auth for authentication. The bilingual aspect is a unique differentiator that requires architectural decisions from day one, not as an afterthought.

The critical success factors are: (1) logging speed under 10 seconds per exercise, (2) proper exercise normalization with canonical IDs and aliases to prevent data fragmentation, and (3) SQLite configured correctly with WAL mode to avoid database locking. The product should follow an exercise-by-exercise flow rather than template-first, prioritizing flexibility for intermediate users. Key risks include implementing i18n as an afterthought (requires rewrite), rigid exercise data models that fragment progress tracking, and slow logging flows that create friction during workouts.

Start with core logging functionality and automatic PR detection, then layer on visualization and advanced features. Avoid social features, AI workout generation, and nutrition tracking (anti-features that dilute focus). The architecture should be server-components-first with Server Actions for mutations, maintaining strict separation between server and client code. Design the database schema with AI extension points (metadata fields) even if not using them initially, as retrofitting is expensive.

## Key Findings

### Recommended Stack

Next.js 16 with App Router provides the ideal foundation, using React 19 Server Components for data fetching and Server Actions for mutations. This eliminates the need for separate API routes while maintaining type safety end-to-end. Drizzle ORM is preferred over Prisma for SQLite projects due to smaller bundle size (7kb), SQL-like API, and excellent edge support. Better Auth is the modern choice for authentication, offering native SQLite support and superior TypeScript integration compared to Auth.js.

**Core technologies:**
- **Next.js 16.1.6+ with App Router**: Server Components for data fetching, Server Actions for mutations, eliminates API routes
- **Drizzle ORM + better-sqlite3**: Type-safe queries, 7kb bundle, SQL-like API, Turso migration path for production
- **Better Auth**: Modern auth with native SQLite support, better DX than Auth.js for new projects
- **Zod + next-safe-action**: Runtime validation with end-to-end type safety for Server Actions
- **Tailwind CSS + shadcn/ui**: Copy-paste components built on Radix UI, you own the code
- **next-intl v4**: App Router-native i18n, supports Server Components
- **Recharts**: React-native charts for PR progress and volume trends

**Critical configuration:**
- SQLite must use WAL mode (`PRAGMA journal_mode=WAL`) to prevent database locking under concurrent writes
- Enable foreign keys (`PRAGMA foreign_keys=ON`) for referential integrity
- TypeScript strict mode with `noUncheckedIndexedAccess`
- Server-only imports for database code to prevent client bundling

### Expected Features

**Must have (table stakes):**
- **Exercise Logging** (sets/reps/weight) with sub-10-second flow
- **Exercise Database** with bilingual support (canonical names + aliases)
- **Exercise History Display** inline during workout for progressive overload
- **Personal Record Tracking** with automatic detection (heaviest weight, best volume, 1RM estimates)
- **Workout History** searchable and filterable
- **Rest Timer** with auto-start and customizable durations
- **Basic Progress Charts** (weight progression, volume trends)
- **Offline Functionality** (critical for gym environments with poor connectivity)
- **Data Export** (CSV) to build trust and prevent lock-in concerns

**Should have (competitive differentiators):**
- **Live PR Notifications** during workout when beating previous bests (motivational boost)
- **Bilingual Exercise System** with search in either language, display in preferred language
- **Exercise-by-Exercise Flow** for flexible workouts vs rigid template-first approach
- **Plate Calculator** for beginners (shows exact plates to load)
- **Warm-up Set Calculator** with percentage-based progressions
- **Advanced PR Types** (volume PRs, rep PRs at specific weights, not just heaviest)
- **Body Measurements** tracking (weight, body fat %, circumferences)

**Defer (v2+):**
- Workout Analytics (volume heatmaps, frequency per muscle group) — HIGH complexity
- RPE Tracking (Rate of Perceived Exertion) — valued by advanced users only
- Superset Support — requires complex timer logic
- Progress Photos — storage complexity
- Template Sharing — wait for community formation
- Social features — explicit anti-feature, massive scope creep

### Architecture Approach

Server-components-first architecture with strict layer separation. Pages are async Server Components that fetch data directly from SQLite via query functions. Mutations use Server Actions validated with Zod, called from Client Components via `useActionState`. Database access is centralized in `lib/queries/` (reads) and `lib/actions/` (writes), never in page components. The exercise catalog uses canonical IDs with separate aliases table to prevent naming fragmentation across languages.

**Major components:**
1. **Presentation Layer** (App Router pages) — Async Server Components fetch data, compose layouts, orchestrate loading
2. **Application Layer** (Server Actions) — Validate with Zod, enforce auth, execute business logic, return serializable results
3. **Data Access Layer** (`lib/queries/`, `lib/actions/`) — Type-safe query functions, single source of truth for database operations
4. **Persistence Layer** (SQLite with WAL mode) — Configured for web app concurrency, foreign keys enabled, proper indexing

**Key patterns:**
- Server Actions replace API routes for mutations (simpler, type-safe, progressive enhancement)
- Database access layer returns typed results (TypeScript inference across app)
- Exercise catalog normalization prevents "Bench Press" vs "Barbell Bench" fragmentation
- i18n with `next-intl` from day one (retrofitting is 10x harder)
- Metadata fields (notes, RPE, timestamps) in schema even if not used initially (enables AI features later)

### Critical Pitfalls

1. **Rigid Exercise Data Model** — Storing exercise names as strings instead of canonical IDs with aliases fragments progress tracking. User logs "Bench Press" Monday and "Barbell Bench Press" Wednesday, app treats as separate exercises, PRs don't calculate correctly. Must design canonical exercise system in Phase 1, too expensive to retrofit.

2. **SQLite Database Locking** — Without WAL mode, concurrent Server Actions cause "database is locked" errors under load. Next.js may spawn multiple processes, each trying to write. Users lose workout data, random 500 errors during logging. Enable `PRAGMA journal_mode=WAL` at database initialization, use singleton connection pattern.

3. **Slow Logging Flow** — Apps that take >30 seconds per exercise have 40% higher abandonment. User has 60-90 second rest periods; if logging takes half that time, app becomes friction. Design for sub-10-second flow: pre-fill previous sets, single-screen logging, optimistic UI, no navigation between sets, indexed queries.

4. **Bilingual UI as Afterthought** — Implementing i18n as `{lang === 'en' ? 'Workout' : '訓練'}` scattered throughout code creates unmaintainable mess. Grammar differs (pluralization, counters), translations become inconsistent. Use `next-intl` from Phase 1, all strings via translation keys, handle pluralization with ICU MessageFormat.

5. **No AI Extension Points** — Launching with minimal schema (only sets/reps/weight), then adding AI requires expensive migrations. AI needs context: perceived effort, rest times, timestamps, notes. Add metadata fields from Phase 1 even if UI doesn't expose them yet (allow NULL, don't force users to fill).

## Implications for Roadmap

Based on research, suggested phase structure:

### Phase 1: Foundation & Data Model
**Rationale:** Everything depends on database schema and core infrastructure. Exercise normalization must be correct from day one (too expensive to fix later). i18n must be architectural decision, not feature addition.

**Delivers:**
- Database schema with canonical exercise IDs + aliases table
- SQLite configuration (WAL mode, foreign keys, indexes)
- Type definitions from schema
- Authentication setup (Better Auth with SQLite adapter)
- i18n foundation (next-intl configuration, translation files)
- Exercise seed data (~50 common exercises with 繁體中文/English aliases)

**Addresses:**
- Critical Pitfall #1 (rigid exercise model) — canonical IDs prevent fragmentation
- Critical Pitfall #2 (database locking) — WAL mode configured at setup
- Critical Pitfall #4 (i18n afterthought) — next-intl from day one
- Critical Pitfall #5 (no AI extension) — metadata fields in schema

**Uses:** Drizzle ORM, better-sqlite3, Better Auth, next-intl, Zod
**Must avoid:** Skipping aliases table, not enabling WAL mode, inline translation strings

### Phase 2: Core Logging Flow
**Rationale:** Validates core value proposition (exercise logging with PR tracking). Must be fast (<10 seconds per exercise) or users abandon. Bilingual exercise search is key differentiator.

**Delivers:**
- Exercise catalog browser with bilingual search (canonical + aliases)
- Workout session creation/management
- Set logging UI (single-screen, pre-filled from history)
- Exercise history display inline during workout
- Basic PR detection (heaviest weight for reps)
- Rest timer (auto-start, customizable)

**Addresses:**
- Critical Pitfall #3 (slow logging) — design for speed, optimistic UI
- Table stakes features (exercise logging, history, PRs, rest timer)

**Implements:**
- Server Actions with Zod validation for mutations
- Query functions for exercise search and workout history
- Client Components with `useActionState` for forms

**Must avoid:** Multi-screen flows, unnecessary animations, unindexed queries, no fuzzy search

### Phase 3: Progress Tracking & Visualization
**Rationale:** Motivation layer on top of core logging. Users need visual feedback on progress (35% higher consistency according to research). Export builds trust.

**Delivers:**
- Workout history page (searchable, filterable)
- Basic progress charts (weight progression, volume trends per exercise)
- PR dashboard (all PRs with dates and improvements)
- Live PR notifications during workout (banner when beating record)
- Data export (CSV)

**Addresses:**
- Competitive differentiator (live PR notifications)
- Table stakes (progress charts, workout history, export)

**Uses:** Recharts for client-side charts, Server Components fetch aggregated data

**Must avoid:** Over-complex analytics, chart libraries that bloat bundle

### Phase 4: Enhancement & Polish
**Rationale:** Quality-of-life features that improve retention but aren't essential for launch. Add based on user feedback.

**Delivers:**
- Plate calculator
- Warm-up set calculator
- Custom exercise creation (user-specific)
- Advanced PR types (volume PRs, 1RM estimates, rep PRs at specific weights)
- Body measurements tracking
- Cloud sync/backup (Turso migration for production)

**Addresses:**
- Competitive differentiators (plate calculator, warm-up calculator, advanced PRs)
- Production deployment (Turso for Vercel)

**Uses:** Same Drizzle ORM code, switch driver from better-sqlite3 to @libsql/client

### Phase 5+: Future Considerations
**Deferred features:**
- Workout analytics (volume heatmaps, frequency trends) — HIGH complexity
- RPE tracking — niche, valued by advanced users only
- Superset support — complex timer logic
- Progress photos — storage complexity
- Template sharing — wait for community
- Data import from competitors — high value for switchers

**Explicitly excluded (anti-features):**
- Social feed (comments, likes, following) — massive scope creep
- AI workout generator — liability concerns, users don't trust it
- Gamification (XP, badges) — feels patronizing to serious lifters
- Video exercise demos — expensive, liability risk
- Nutrition tracking — different domain, excellent dedicated apps exist
- Complex periodization builder — too niche, confuses 99% of users

### Phase Ordering Rationale

- **Phase 1 first** because schema changes are exponentially harder after data exists. Exercise normalization and i18n must be correct from day one.
- **Phase 2 validates core loop** (select exercise → see history → log sets → detect PRs → motivate) before adding visualization.
- **Phase 3 adds motivation layer** (charts, live PR notifications) once logging flow is proven fast and reliable.
- **Phase 4 deferred** until user feedback shows which enhancements matter most (plate calculator vs warm-up calculator vs body measurements).
- **Offline support** is tricky for server-first architecture — document as known limitation for MVP, consider PWA approach in Phase 4+ if users demand it.

### Research Flags

Phases likely needing deeper research during planning:
- **Phase 3 (Charts):** Recharts vs Tremor tradeoff, chart performance with large datasets
- **Phase 4 (Cloud Sync):** Turso migration mechanics, conflict resolution for multi-device
- **Phase 5+ (Data Import):** CSV format variations across competitors (Strong, Hevy, JEFIT)

Phases with standard patterns (skip research-phase):
- **Phase 1 (Database):** Well-documented SQLite + Drizzle patterns
- **Phase 2 (Logging):** Standard Server Actions + forms patterns
- **Phase 3 (Auth):** Better Auth has excellent docs for SQLite adapter

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | All core technologies verified with official 2026 documentation. Drizzle vs Prisma comparison from multiple current sources. Better Auth vs Auth.js based on WorkOS 2026 analysis. |
| Features | HIGH | Direct analysis of Strong, JEFIT, Hevy, FitNotes feature sets. Table stakes vs differentiators validated across competitor research and industry best practices. |
| Architecture | HIGH | Next.js App Router patterns verified with official docs and 2026 architecture guides. Server Actions + SQLite patterns documented. Exercise normalization pattern validated across fitness data model sources. |
| Pitfalls | MEDIUM | Domain pitfalls verified across multiple fitness app failure case studies. Technical pitfalls (SQLite locking, i18n) verified with official docs. Some UX pitfalls inferred from competitor reviews and industry patterns. |

**Overall confidence:** HIGH

Research is comprehensive across all four dimensions. Stack recommendations are current for 2026 with official source verification. Feature analysis is grounded in actual competitor products. Architecture follows Next.js 16 best practices. Pitfalls are validated across both technical documentation and domain-specific failure patterns.

### Gaps to Address

**Minor gaps:**
- **Offline functionality** is documented as challenging for server-first architecture. For MVP, document as known limitation (app requires connection to log workouts). Revisit in Phase 4+ if user feedback demands it, likely via PWA + IndexedDB for local queue.
- **Exercise database size** started at ~50 exercises for MVP. Monitor analytics for "exercise not found" searches to prioritize additions. Plan custom exercise creation for Phase 4.
- **Turso production migration** mechanics are documented but not tested. Include migration testing in Phase 4 planning before production deployment.

**No critical gaps** that block roadmap creation. Proceed with confidence.

## Sources

### Primary (HIGH confidence)
- Next.js 16.1.6 Official Documentation — App Router, Server Components, Server Actions
- Drizzle ORM Documentation v0.45.1 — SQLite drivers, migrations, type safety
- Better Auth Documentation — SQLite adapter, App Router integration
- next-intl v4 Documentation — Server Components i18n
- shadcn/ui Documentation — Component installation, Radix UI foundation
- Zod Documentation v4 — Schema validation
- SQLite WAL Documentation — Write-Ahead Logging for concurrency
- Recharts Documentation — React chart library

### Secondary (MEDIUM confidence)
- WorkOS: Top 5 Auth Solutions for Next.js 2026 — Better Auth vs NextAuth comparison
- Drizzle vs Prisma 2026 Analysis (Makerkit) — Performance, bundle size, DX
- Strong, JEFIT, Hevy, FitNotes feature analysis — Competitor research
- Best Workout Tracker Apps 2026 Comparison (JEFIT) — Industry landscape
- Next.js Server Actions Guide (Makerkit) — Type safety patterns
- Fitness App Development Challenges (DECODE, Codiant) — Domain pitfalls
- Top Workout Tracking Mistakes (JEFIT) — UX pitfalls
- How to Design Scalable Data Model for Workout Tracking (Dittofi, Back4App) — Schema patterns
- Next.js Architecture in 2026 (yogijs.tech) — App Router patterns
- SQLite Internals: WAL (Fly.io) — Concurrency deep dive

### Tertiary (LOW confidence)
- Various fitness app UX research articles — Validated patterns against multiple sources
- Reddit discussions on workout trackers — User sentiment, needs validation
- npm trends for date-fns vs Day.js — Download statistics

---
*Research completed: 2026-02-13*
*Ready for roadmap: yes*
