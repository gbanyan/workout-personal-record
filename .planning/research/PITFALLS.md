# Domain Pitfalls

**Domain:** Workout Tracking Application (Bilingual, Next.js + SQLite)
**Researched:** 2026-02-13
**Confidence:** MEDIUM

## Critical Pitfalls

Mistakes that cause rewrites or major issues.

### Pitfall 1: Rigid Exercise Data Model (No Aliases)

**What goes wrong:**
Exercise naming is highly variable. "Bench Press" might be logged as "Barbell Bench Press," "Flat Bench," "BP," or in another language (繁體中文: "臥推"). Without canonical names + aliases, each variation creates a separate exercise in the database, fragmenting workout history and making progress tracking impossible.

**Why it happens:**
Developers treat exercise names as simple strings instead of recognizing that the same physical movement has dozens of valid names across languages, gym cultures, and user preferences.

**Consequences:**
- User logs "Bench Press" Monday and "Barbell Bench Press" Wednesday → app thinks these are different exercises
- Progress charts show two separate exercises with incomplete data
- Search becomes unreliable (searching "bench" might miss "臥推")
- AI features can't aggregate data because they can't detect the same exercise
- Forces database rewrite once discovered post-launch

**Prevention:**
- Design schema with canonical exercise IDs from day one
- Store user input as an alias, resolve to canonical ID on save
- Build exercise normalization into Phase 1 (Core Data Model)
- Consider full-text search with trigrams for fuzzy matching across languages

**Detection:**
- During testing: Same user logs identical workout with slight name variations
- Post-launch: Users report "app lost my progress" when they change how they spell exercise names
- Analytics: High number of unique exercises per user (>200 suggests fragmentation)

**Phase to address:**
Phase 1 (Core Data Model) — must be in schema from the start, too expensive to retrofit.

---

### Pitfall 2: SQLite Database Locking in Next.js App Router

**What goes wrong:**
SQLite in Next.js App Router environment encounters "database is locked" errors when multiple server actions or route handlers attempt concurrent writes. Next.js serverless functions may spawn multiple Node processes, each trying to write to the same SQLite file.

**Why it happens:**
- Default SQLite mode doesn't handle concurrent writes well
- Next.js App Router may execute server actions in parallel
- Developers assume SQLite "just works" without WAL mode configuration
- Better-sqlite3 synchronous API conflicts with Next.js serverless expectations

**Consequences:**
- Random 500 errors during workout logging
- Lost workout data when writes fail silently
- Users logging between sets hit errors → frustration → app abandonment
- Database corruption if improper locking recovery attempted

**Prevention:**
- Enable WAL (Write-Ahead Logging) mode immediately: `PRAGMA journal_mode=WAL`
- Use singleton pattern for database connection (one connection per process)
- Implement proper connection pooling for App Router
- Consider Litestream for real-time backup (prevents catastrophic data loss)
- Add retry logic with exponential backoff for write operations
- Never use asynchronous SQLite libraries with synchronous patterns

**Detection:**
- Development: Run concurrent requests in testing (e.g., multiple form submissions)
- Logs show: "SqliteError: database is locked"
- Production: Spike in 500 errors during peak usage times

**Phase to address:**
Phase 1 (Database Setup) — configure WAL mode before first deployment.

---

### Pitfall 3: Logging Flow Too Slow for Gym Use

**What goes wrong:**
Workout logging takes >30 seconds per exercise because of too many screens, unnecessary animations, or slow database queries. User resting between sets has 60-90 seconds; if logging takes half that time, app becomes friction instead of tool.

**Why it happens:**
- Developers optimize for "feature richness" instead of speed
- UI designed for demo screenshots, not gym floor reality
- Database queries not optimized (N+1 queries, missing indexes)
- Every action requires full page reload or slow navigation
- Form validation too aggressive (blocks submission for minor issues)

**Consequences:**
- 40% higher abandonment rate (confirmed by research)
- Users switch to paper notebooks or competitor apps
- Negative reviews: "too slow to use during workout"
- Feature bloat makes simple task complex

**Prevention:**
- Design for "under 10 seconds per exercise" as hard requirement
- Smart defaults: pre-fill previous set's weight/reps
- Single-screen logging (no navigation between sets)
- Optimistic UI updates (show immediately, sync in background)
- Index all frequently queried fields (exercise_id, user_id, workout_date)
- Use server actions with streaming responses for instant feedback
- Test on actual gym floor with 60-second timer running

**Detection:**
- Stopwatch testing: time from "start exercise" to "logged and ready for next set"
- User testing: watch actual gym users, not office environment
- Warning sign: users abandoning mid-workout in analytics

**Phase to address:**
Phase 2 (Logging Flow) — core UX optimization must happen before adding features.

---

### Pitfall 4: Bilingual UI as Afterthought (String Interpolation Hell)

**What goes wrong:**
Bilingual support implemented as `{lang === 'en' ? 'Workout' : '訓練'}` scattered throughout codebase. Adding new strings requires finding every conditional. Grammar rules differ (English: "3 sets", Chinese: "3 組"), causing broken translations.

**Why it happens:**
- Starting with English-only, adding Chinese later
- Not using i18n library from day one
- Underestimating grammatical differences between languages
- Hard-coding strings in components instead of translation keys

**Consequences:**
- Every new feature requires translation hunt across files
- Inconsistent translations (same English word translated differently)
- Pluralization breaks ("1 sets" in English, incorrect counters in Chinese)
- Technical debt accumulates, eventually requires rewrite
- Cannot easily add third language if product expands

**Prevention:**
- Use `next-intl` or `react-i18next` from Phase 1
- All user-facing strings through translation keys: `t('workout.title')`
- Separate translation files: `en.json`, `zh-TW.json`
- Handle pluralization properly: ICU MessageFormat
- Test both languages equally during development
- Consider RTL support even if not needed (validates i18n architecture)

**Detection:**
- Code review: seeing string literals in JSX instead of translation keys
- Developer friction: "where do I add this new string?"
- Bug reports: inconsistent or missing translations

**Phase to address:**
Phase 1 (Setup & i18n Foundation) — must be architectural decision, not feature addition.

---

### Pitfall 5: No AI Extension Points in Data Schema

**What goes wrong:**
When adding AI features later, realize workout data doesn't capture necessary context. AI needs exercise form notes, perceived difficulty, muscle activation, rest times — but schema only stores sets/reps/weight. Requires migration affecting all existing data.

**Why it happens:**
- Building "workout logger" without thinking about future "AI coach"
- Minimal schema design: just the data needed for current features
- Not researching what AI models need for personalization
- Assuming AI can work with whatever data exists

**Consequences:**
- Complex schema migrations when adding AI
- Historical data can't be used for AI training (lost context)
- AI features launch with "requires new data" limitation
- Competitive disadvantage (AI apps collecting richer data from day one)

**Prevention:**
- Add metadata fields from Phase 1: `notes TEXT`, `perceived_effort INTEGER (1-10)`, `rest_seconds INTEGER`
- Store timestamps: `started_at`, `completed_at` (not just date)
- Allow NULL for optional AI fields (don't force users to fill everything)
- Use JSONB/JSON column for extensible metadata without schema changes
- Research AI fitness app data models before finalizing schema
- Design for "good enough AI with basic data, great AI with optional data"

**Detection:**
- Schema review: Can you answer "how long did this workout take?" — if no, missing data
- AI planning: List 5 AI features you want → check if current schema supports them
- Comparison: Look at Fitbod, Strong, Hevy schemas (via public APIs/docs)

**Phase to address:**
Phase 1 (Database Schema) — AI fields must be in schema from start, even if UI doesn't expose them yet.

---

### Pitfall 6: Authentication Implemented Wrong for Server-Side-Only Architecture

**What goes wrong:**
Using client-side auth patterns (storing tokens in localStorage, client-side redirects) in a server-components-first Next.js app. Session validation happens on client, bypassing server security. Server actions don't verify auth, trusting client.

**Why it happens:**
- Following outdated Next.js auth tutorials (pre-App Router)
- Not understanding Server Components security model
- Treating Server Actions like client-side functions
- Copy-pasting auth code without understanding execution context

**Consequences:**
- Security vulnerabilities: unauthorized users can call Server Actions directly
- Broken SSR: page renders without user data, then flickers when client hydrates
- Edge deployment fails (localStorage doesn't exist on edge)
- CSRF vulnerabilities if not using proper session cookies

**Prevention:**
- Use Next.js-native auth: Auth.js (NextAuth v5) with App Router support
- Store sessions in HTTP-only cookies (not localStorage)
- Validate auth in every Server Action: `const session = await auth(); if (!session) throw`
- Use middleware for route protection (not client-side redirects)
- Test with JavaScript disabled → pages should still show correct auth state
- Set cookie flags: `HttpOnly`, `Secure`, `SameSite=Lax`

**Detection:**
- Try calling Server Action directly (e.g., via curl) without auth → should fail
- Disable JavaScript → should redirect to login, not show empty page
- Check cookies: if JWT in localStorage instead of HTTP-only cookie, wrong pattern

**Phase to address:**
Phase 3 (Authentication) — must follow App Router patterns, not Pages Router patterns.

---

## Moderate Pitfalls

### Pitfall 7: Tracking Everything (Analysis Paralysis)

**What goes wrong:**
App asks users to log weight, reps, rest time, perceived effort, muscle activation, form quality, sleep quality, nutrition, mood for every set. User abandons app because logging takes longer than the workout.

**Prevention:**
- MVP: Only weight, reps, sets (3 fields max per set)
- Phase 2: Add optional rest timer (auto-tracked, not manual entry)
- Phase 3+: Progressive disclosure of advanced metrics
- Never make optional fields feel mandatory (no red asterisks everywhere)

---

### Pitfall 8: Exercise Search Without Fuzzy Matching

**What goes wrong:**
User searches "bench press" but exercise is stored as "Barbell Bench Press" → no results. User gives up and manually scrolls through 1000+ exercises.

**Prevention:**
- Implement trigram-based full-text search (PostgreSQL `pg_trgm` equivalent for SQLite)
- Search across canonical name + all aliases
- Use `LIKE '%bench%'` at minimum (better: FTS5 in SQLite)
- Support bilingual search: "臥推" should find "Bench Press" if aliased
- Show "did you mean?" suggestions

**Phase to address:**
Phase 2 (Exercise Selection UI) — core to usability, but can start simple and improve.

---

### Pitfall 9: No Offline Support (Gym Dead Zones)

**What goes wrong:**
User in gym basement with no signal → can't log workout → closes app in frustration. Data lost if they try anyway.

**Prevention:**
- Phase 1: Consider Next.js with SQLite on server as server-side-only (acceptable for MVP)
- Phase 3+: Add service worker with IndexedDB caching for offline writes
- Show "offline mode" indicator clearly
- Sync when connection returns

**Note:** For server-side-only architecture, this is a known tradeoff. Document limitation early.

**Phase to address:**
Phase 3+ (PWA Enhancement) — nice-to-have, not MVP blocker for server-rendered app.

---

### Pitfall 10: Historical Data Migration Nightmare

**What goes wrong:**
Users want to import workout history from other apps (Strong, Hevy, Jefit), but schema differences make migration impossible. User loses years of data.

**Prevention:**
- Research common export formats (CSV with standard columns)
- Phase 2+: Build import tool for at least one major competitor
- Map their exercise names to your canonical IDs
- Allow users to review mapping before import (fuzzy match with confirmation)

**Phase to address:**
Phase 4+ (Data Import) — not MVP, but high user value for switchers.

---

## Minor Pitfalls

### Pitfall 11: Over-Engineering Rest Timer

**What goes wrong:**
Rest timer has custom animations, sounds, haptics, background notifications, Siri integration before basic logging works.

**Prevention:**
- Phase 1: No timer (users use phone's built-in timer)
- Phase 2: Simple countdown with browser notification
- Phase 3+: Enhancements if analytics show high usage

---

### Pitfall 12: Not Validating User Input (Garbage Data)

**What goes wrong:**
User accidentally logs "10000 kg" bench press or "-5 reps" because app doesn't validate.

**Prevention:**
- Validate ranges: weight 0-1000kg, reps 1-100, sets 1-20
- Show warnings for unusual values: "500kg bench press — is this correct?"
- Allow override (powerlifters exist), but confirm outliers

**Phase to address:**
Phase 2 (Logging Flow) — add with form submission logic.

---

### Pitfall 13: Hardcoded Exercise List (Not Extensible)

**What goes wrong:**
Exercise database has 500 exercises, but user's gym has unusual equipment or exercises not in the list. User can't log their actual workout.

**Prevention:**
- Allow custom exercises: user can add their own with name + muscle group
- Custom exercises are user-specific (don't pollute global database)
- Eventually: suggest custom exercises become official if commonly added

**Phase to address:**
Phase 2 (Exercise Management) — important for real-world usage.

---

## Technical Debt Patterns

Shortcuts that seem reasonable but create long-term problems.

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Skip WAL mode config | Faster initial setup | Database locking in production | Never — 5 min to configure |
| Inline translations | No i18n library to learn | Unmaintainable, blocks new languages | Never for bilingual project |
| No exercise aliases | Simpler schema | Fragmented progress tracking, user frustration | Never — core to domain |
| Client-side auth only | Easier to understand | Security vulnerabilities, SSR breaks | Never with App Router |
| No input validation | Ship feature faster | Bad data, confused users, support burden | Never for production |
| Skip indexes on queries | Faster dev iteration | Slow queries at scale | MVP only, add before beta |
| Hard-code exercise list | Don't need custom exercise UI | Users can't log their actual workouts | Alpha only, critical for real users |
| No optimistic UI | Simpler state management | Feels slow during workout | MVP acceptable, improve Phase 2 |

## Performance Traps

Patterns that work at small scale but fail as usage grows.

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Loading all exercises on page load | 1000+ exercise dropdown laggy | Virtualized list, search-first UI | >500 exercises |
| N+1 queries for workout history | Slow workout detail page | Use JOINs, eager loading | >50 workouts |
| No indexes on user_id + date | History page slow | Add compound index | >1000 workout logs |
| Full table scan for exercise search | Search takes >2 seconds | Full-text search (FTS5) | >500 exercises |
| Storing images in SQLite as blobs | Database file grows to GB | Store in filesystem/CDN, reference path | >100 users with photos |
| Recalculating stats on every page load | Dashboard slow | Cache computed stats, recompute on write | >200 logged workouts |

## Integration Gotchas

Common mistakes when connecting to external services.

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Exercise API (ExerciseDB) | Calling API on every search | Cache exercises locally, sync periodically |
| Authentication (NextAuth) | Using Pages Router patterns in App Router | Use NextAuth v5 (Auth.js) with `auth()` helper |
| File uploads (exercise videos) | Storing in SQLite | Use R2/S3, store URLs only |
| Analytics | Client-side only tracking | Use Server Actions to log server events |
| Wearables (future) | Assuming realtime sync | Design for batch imports, handle stale data |

## Security Mistakes

Domain-specific security issues beyond general web security.

| Mistake | Risk | Prevention |
|---------|------|------------|
| Exposing other users' workout data | Privacy violation, data leak | Add `user_id` filter to ALL queries, test multi-tenant isolation |
| No rate limiting on Server Actions | User can spam database, DoS | Use `@vercel/rate-limit` or Upstash Redis |
| Trusting client-sent exercise_id | User modifies request, logs fake exercise | Validate exercise exists in DB before logging |
| No CSRF protection on Server Actions | Session hijacking | Use Next.js built-in CSRF (enabled by default in App Router) |
| Storing session in localStorage | XSS vulnerability | HTTP-only cookies only |

## UX Pitfalls

Common user experience mistakes in this domain.

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| Forcing workout plan selection | User just wants to log today's workout | Allow free-form logging, plans optional |
| Requiring all fields before save | User loses data if they exit mid-workout | Auto-save drafts, allow partial completion |
| No visual progress feedback | User doesn't see improvement, loses motivation | Show PR badges, progress charts on workout summary |
| Confusing exercise names | "What's the difference between 'Bench Press' and 'Barbell Bench Press'?" | Group similar exercises, show images/videos |
| Hiding rest timer | User switches apps to use timer | Make timer prominent, allow background notifications |
| Too many screens to log one set | Friction kills habit | Single-screen logging with smart defaults |

## "Looks Done But Isn't" Checklist

Things that appear complete but are missing critical pieces.

- [ ] **Exercise search:** Works with exact match, but users type partial names → add fuzzy search
- [ ] **Authentication:** Login works, but Server Actions don't verify session → add auth checks
- [ ] **Bilingual UI:** Both languages render, but plurals broken ("1 sets") → use ICU MessageFormat
- [ ] **Progress tracking:** Charts show data, but different spellings fragment it → implement canonical exercise IDs
- [ ] **Database:** Basic queries work, but no indexes → add indexes before production
- [ ] **Workout logging:** Saves successfully, but no validation → users log impossible values (10000kg)
- [ ] **Mobile UI:** Looks good in simulator, but slow on actual gym floor → test with slow 3G throttling
- [ ] **SQLite setup:** Database works locally, but locks under concurrent load → enable WAL mode

## Recovery Strategies

When pitfalls occur despite prevention, how to recover.

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| No exercise aliases | HIGH | 1. Add canonical_exercise_id, aliases table 2. Dedupe existing exercises 3. Migrate user data 4. User review/confirmation UI |
| Wrong auth pattern | MEDIUM | 1. Add Auth.js 2. Migrate sessions 3. Add auth checks to all Server Actions 4. Test thoroughly |
| Database locking | LOW | 1. Add WAL mode pragma 2. Implement singleton connection 3. Deploy update 4. Monitor errors |
| No i18n library | MEDIUM | 1. Install next-intl 2. Extract all strings 3. Create translation files 4. Replace inline strings |
| Missing indexes | LOW | 1. Identify slow queries 2. Add indexes via migration 3. Deploy 4. Monitor query performance |
| Slow logging flow | MEDIUM | 1. Profile bottlenecks 2. Add optimistic UI 3. Optimize queries 4. Simplify UI flow |

## Pitfall-to-Phase Mapping

How roadmap phases should address these pitfalls.

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| No exercise aliases (Critical #1) | Phase 1 - Data Model | Can user log "Bench" and "Barbell Bench" and see unified history? |
| Database locking (Critical #2) | Phase 1 - DB Setup | Run concurrent Server Actions, check for lock errors |
| Slow logging (Critical #3) | Phase 2 - Logging Flow | Stopwatch test: <10sec per exercise including database save |
| i18n afterthought (Critical #4) | Phase 1 - Setup | All strings use translation keys, no inline conditionals |
| No AI extension points (Critical #5) | Phase 1 - Schema | Schema includes optional metadata fields (notes, effort, timestamps) |
| Wrong auth pattern (Critical #6) | Phase 3 - Auth | Server Actions reject unauthenticated requests |
| Tracking everything (Moderate #7) | Phase 2 - MVP Logging | Only 3 fields required: weight, reps, exercise |
| No fuzzy search (Moderate #8) | Phase 2 - Exercise Selection | Partial names return results |
| No offline support (Moderate #9) | Phase 3+ - PWA (optional) | Document as known limitation for server-first architecture |
| Import nightmare (Moderate #10) | Phase 4+ - Data Import | Can import CSV from at least one competitor |

## Sources

**Workout Tracking Domain:**
- [Top Workout Tracking Mistakes - Jefit](https://www.jefit.com/wp/guide/top-workout-tracking-mistakes-and-how-to-avoid-them-for-better-results/)
- [7 Things People Hate in Fitness Apps - Ready4S](https://www.ready4s.com/blog/7-things-people-hate-in-fitness-apps)
- [Fitness Trackers Sabotaging Motivation Study - Men's Journal](https://www.mensjournal.com/health-fitness/fitness-trackers-might-be-quietly-sabotaging-your-motivation-study-finds)
- [Fitness Apps Are Hard - Why Our App Died - Medium](https://medium.com/@captaincole/fitness-apps-are-hard-and-other-reasons-why-our-app-died-b39b461267ec)

**App Development Failures:**
- [Fitness App Development Challenges - DECODE](https://decode.agency/article/fitness-app-development-challenges/)
- [Why Most Fitness Apps Fail - Apidots](https://apidots.com/blog/why-fitness-apps-fail-and-how-to-build-successful-fitness-apps/)
- [Fitness App Development Challenges - Codiant](https://codiant.com/blog/challenges-in-building-a-fitness-app/)

**UX Research:**
- [Fitness App UI Design Principles - Stormotion](https://stormotion.io/blog/fitness-app-ux/)
- [Designing a Lightweight Workout Log - Medium](https://georgewang89.medium.com/designing-a-lightweight-workout-log-bd430039762f)
- [Fast Workout Tracking with Swipe Actions - Setgraph](https://setgraph.app/articles/fast-workout-tracking-with-swipe-actions-in-setgraph)

**Data Model:**
- [How to Design a Scalable Data Model for Workout Tracking - Dittofi](https://www.dittofi.com/learn/how-to-design-a-data-model-for-a-workout-tracking-app)
- [Designing Data Structure to Track Workouts - 1df.co](https://1df.co/designing-data-structure-to-track-workouts/)
- [Database Schema for Fitness Tracking - Back4App](https://www.back4app.com/tutorials/how-to-build-a-database-schema-for-a-fitness-tracking-application)

**Exercise Database:**
- [Free Exercise Database - GitHub](https://github.com/yuhonas/free-exercise-db)
- [ExerciseDB API - GitHub](https://github.com/ExerciseDB/exercisedb-api)

**Next.js + SQLite:**
- [Using SQLite with Next.js 13 - Plain English](https://plainenglish.io/blog/using-sqlite-with-next-js-13)
- [SQLite Database Locked Error - better-sqlite3 Issue #1155](https://github.com/WiseLibs/better-sqlite3/issues/1155)
- [Next.js with Prisma and SQLite - Robin Wieruch](https://www.robinwieruch.de/next-prisma-sqlite/)

**Authentication:**
- [Top Authentication Solutions for Next.js 2026 - WorkOS](https://workos.com/blog/top-authentication-solutions-nextjs-2026)
- [Next.js Authentication Guide - Official Docs](https://nextjs.org/docs/app/guides/authentication)
- [Complete Authentication Guide for App Router - Clerk](https://clerk.com/articles/complete-authentication-guide-for-nextjs-app-router)

**AI Integration:**
- [AI-Powered Fitness App Development - Intelegain](https://www.intelegain.com/how-to-build-an-ai-powered-fitness-app-a-complete-guide/)
- [How to Build AI Fitness App - Lowcode Agency](https://www.lowcode.agency/blog/ai-fitness-app-development-guide)

---
*Pitfalls research for: Workout Personal Record (Bilingual Fitness Tracker)*
*Researched: 2026-02-13*
*Confidence: MEDIUM (Web search findings verified across multiple sources, some domain-specific patterns from training data validated against current 2026 resources)*
