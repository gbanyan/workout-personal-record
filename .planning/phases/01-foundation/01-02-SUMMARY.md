---
phase: 01-foundation
plan: 02
subsystem: authentication-i18n
status: complete
completed: 2026-02-13
duration_minutes: 6
tags:
  - better-auth
  - next-intl
  - authentication
  - i18n
  - middleware
  - sqlite
dependencies:
  requires:
    - database-schema
    - next-js-project
  provides:
    - better-auth-server
    - auth-api-endpoints
    - auth-client-hooks
    - next-intl-routing
    - bilingual-translations
    - combined-middleware
    - auth-database-tables
  affects:
    - all-auth-ui-pages
    - protected-routes
    - locale-routing
tech_stack:
  added:
    - Better Auth 1.4.18 (email/password provider)
    - Better Auth Drizzle adapter for SQLite
    - Better Auth nextCookies plugin for HTTP-only sessions
    - next-intl 4.8.2 routing and translations
    - @tailwindcss/postcss 4.1.18
  patterns:
    - HTTP-only session cookies via Better Auth nextCookies plugin
    - Locale-aware routing with next-intl middleware
    - Combined middleware for i18n + auth protection
    - Traditional Chinese (zh-TW) as default locale
    - Session-based route protection in Edge middleware
key_files:
  created:
    - lib/auth/index.ts
    - lib/auth/client.ts
    - app/api/auth/[...all]/route.ts
    - i18n/routing.ts
    - middleware.ts
    - messages/en.json
    - messages/zh-TW.json
    - app/[locale]/layout.tsx
    - app/[locale]/page.tsx
    - scripts/init-auth-db.ts
  modified:
    - i18n/request.ts
    - app/layout.tsx
    - package.json
    - postcss.config.mjs
decisions:
  - summary: "Initialize Better Auth tables directly with SQLite script instead of using Better Auth CLI"
    rationale: "Better Auth CLI fails when server-only import is present in db config, and removing it temporarily would require manual intervention"
    impact: "Auth tables created successfully, Better Auth works correctly"
    alternatives: "Could have temporarily removed server-only import, run CLI, then restore it - but direct table creation is cleaner for automation"
  - summary: "Remove type: commonjs from package.json to enable ESM for middleware"
    rationale: "Next.js middleware requires ESM module format, but package.json had type: commonjs which caused module format conflict"
    impact: "Middleware now works correctly with both next-intl and Better Auth session cookies"
    alternatives: "Could have used .mjs extension for middleware, but removing type declaration is cleaner"
  - summary: "Install @tailwindcss/postcss for Tailwind CSS v4 compatibility"
    rationale: "Tailwind CSS v4 moved PostCSS plugin to separate package, old tailwindcss plugin no longer works"
    impact: "CSS compilation works, app loads correctly"
    alternatives: "Could have downgraded to Tailwind CSS v3, but staying on v4 is better for future compatibility"
metrics:
  tasks_completed: 2
  commits: 3
  files_created: 10
  files_modified: 4
  duration_minutes: 6
  completed_date: 2026-02-13
---

# Phase 01 Plan 02: Authentication and i18n Infrastructure Summary

**One-liner:** Better Auth with SQLite email/password authentication and next-intl bilingual routing (zh-TW/en) configured with combined middleware for locale-aware auth protection.

## What Was Built

Implemented complete authentication backend with Better Auth and bilingual internationalization with next-intl, including a combined middleware that handles both locale routing and session-based route protection.

### Task 1: Configure next-intl with locale routing and translation files
- Created i18n/routing.ts with locales ['en', 'zh-TW'] and defaultLocale 'zh-TW'
- Updated i18n/request.ts to validate locale against routing config and dynamically import messages
- Created messages/en.json with 5 namespaces:
  - **Common:** App name, loading, error, CRUD actions (7 keys)
  - **Auth:** Sign up/in/out, form labels, validation messages (16 keys)
  - **Nav:** Main navigation items (3 keys)
  - **HomePage:** Landing page content (3 keys)
  - **Language:** Language toggle (2 keys)
- Created messages/zh-TW.json with matching Traditional Chinese translations (31 total keys)
- Updated app/layout.tsx to be minimal wrapper (just passes children)
- Created app/[locale]/layout.tsx with:
  - Locale validation against routing.locales
  - NextIntlClientProvider wrapping children
  - Dynamic metadata with translated app name
  - HTML lang attribute set to locale

**Commit:** aa0765a - feat(01-foundation-02): configure next-intl with locale routing and translation files

### Task 2: Configure Better Auth and create combined middleware
- Created lib/auth/index.ts with Better Auth server configuration:
  - drizzleAdapter with SQLite provider using existing db instance
  - emailAndPassword provider enabled
  - session.cookieCache enabled (5 min maxAge)
  - nextCookies() plugin for HTTP-only session cookies
- Created scripts/init-auth-db.ts and initialized 4 Better Auth tables:
  - **user:** id, email, emailVerified, name, image, timestamps
  - **session:** id, userId, expiresAt, token, ipAddress, userAgent, timestamps
  - **account:** id, userId, accountId, providerId, tokens, password, timestamps
  - **verification:** id, identifier, value, expiresAt, timestamps
- Created lib/auth/client.ts with React client:
  - createAuthClient with baseURL from env or localhost
  - Exported hooks: signIn, signUp, signOut, useSession
- Created app/api/auth/[...all]/route.ts:
  - Exports GET and POST handlers via toNextJsHandler(auth)
  - Handles all Better Auth endpoints (/api/auth/*)
- Created middleware.ts with combined i18n + auth logic:
  - Runs next-intl middleware first for locale routing
  - Checks better-auth.session_token cookie for auth status
  - Protected routes: /workouts, /exercises, /progress (redirect to login if not authenticated)
  - Auth routes: /login, /signup (redirect to workouts if authenticated)
  - Matcher excludes /api routes so Better Auth API works unimpeded

**Commit:** 1b0ac35 - feat(01-foundation-02): configure Better Auth and create combined middleware

### Auto-fixed Issues (Deviations)

**1. [Rule 1 - Bug] Tailwind CSS v4 PostCSS plugin incompatibility**
- **Found during:** Task 2 verification (locale page testing)
- **Issue:** Tailwind CSS v4 requires @tailwindcss/postcss package, old tailwindcss PostCSS plugin no longer works
- **Fix:** Installed @tailwindcss/postcss and updated postcss.config.mjs
- **Files modified:** postcss.config.mjs, package.json
- **Commit:** 130ea2d

**2. [Rule 2 - Missing Critical Functionality] Homepage not in locale routing structure**
- **Found during:** Task 2 verification (locale routing test)
- **Issue:** app/page.tsx at root level, but [locale] layout requires pages inside app/[locale]/ directory
- **Fix:** Moved app/page.tsx to app/[locale]/page.tsx and updated to use next-intl useTranslations
- **Files created:** app/[locale]/page.tsx
- **Files deleted:** app/page.tsx
- **Commit:** 130ea2d

**3. [Rule 3 - Blocking Issue] Better Auth CLI cannot run with server-only import**
- **Found during:** Task 2 (Better Auth table generation)
- **Issue:** Better Auth CLI fails when lib/db/index.ts has 'server-only' import
- **Fix:** Created manual SQLite script to initialize auth tables directly
- **Files created:** scripts/init-auth-db.ts
- **Commit:** Included in 1b0ac35

**4. [Rule 3 - Blocking Issue] Next.js middleware requires ESM but package.json specified CommonJS**
- **Found during:** Task 2 verification (auth endpoint test)
- **Issue:** package.json had "type": "commonjs" which conflicts with ESM syntax required by Next.js Edge middleware
- **Fix:** Removed "type": "commonjs" from package.json to allow automatic ESM handling
- **Files modified:** package.json
- **Commit:** Included in 1b0ac35

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Tailwind CSS v4 PostCSS configuration**
- **Found during:** Overall verification
- **Issue:** postcss.config.mjs using old 'tailwindcss' plugin which no longer works in v4
- **Fix:** Installed @tailwindcss/postcss and updated PostCSS config
- **Files modified:** postcss.config.mjs, package.json, package-lock.json
- **Commit:** 130ea2d

**2. [Rule 2 - Missing Critical Functionality] Page structure for locale routing**
- **Found during:** Locale routing verification
- **Issue:** Homepage was at app/page.tsx but next-intl routing requires pages inside app/[locale]/
- **Fix:** Moved page to app/[locale]/page.tsx and updated to use translations
- **Files modified:** app/[locale]/page.tsx (created), app/page.tsx (deleted)
- **Commit:** 130ea2d

**3. [Rule 3 - Blocking Issue] Better Auth CLI incompatibility**
- **Found during:** Task 2
- **Issue:** Better Auth CLI requires removing server-only import, blocking automation
- **Fix:** Created init-auth-db.ts script to create tables directly with SQLite
- **Files created:** scripts/init-auth-db.ts
- **Commit:** 1b0ac35

**4. [Rule 3 - Blocking Issue] CommonJS module format conflict**
- **Found during:** Task 2 verification
- **Issue:** package.json type: commonjs prevents middleware from using ESM
- **Fix:** Removed type field from package.json (Next.js handles module format automatically)
- **Files modified:** package.json
- **Commit:** 1b0ac35

## Verification Results

All success criteria met:

- ✅ Auth API responds: `curl http://localhost:3000/api/auth/ok` returns `{"ok":true}`
- ✅ Locale routing works: `/zh-TW` shows "健身記錄" title, `/en` shows "Workout Tracker"
- ✅ Translation files parse correctly with matching key structures (5 namespaces, 31 keys each)
- ✅ Middleware redirects unauthenticated users (checked session_token cookie logic)
- ✅ TypeScript compiles: `npx tsc --noEmit` passes
- ✅ Better Auth tables exist: user, session, account, verification in SQLite database
- ✅ Better Auth configured with drizzleAdapter, emailAndPassword, nextCookies plugin
- ✅ Auth client exports React hooks: signIn, signUp, signOut, useSession
- ✅ Combined middleware handles both i18n routing and auth protection

## Impact & Next Steps

**Foundation established for:**
- Phase 01 Plan 03: Auth UI pages (login, signup) will use these translations and auth hooks
- Protected routes: /workouts, /exercises, /progress pages can rely on middleware protection
- Bilingual user experience: All UI components can use next-intl translations
- Session management: Better Auth handles signup, login, session refresh, logout

**Critical architectural decisions locked in:**
- Traditional Chinese (zh-TW) as default locale (primary audience)
- HTTP-only session cookies (more secure than localStorage)
- Combined middleware pattern (single middleware handles multiple concerns)
- Locale-aware redirects (login redirect preserves locale)
- Session-based auth (not JWT) with 5-minute cookie cache

**Technical capabilities unlocked:**
- Email/password signup and login ready (just needs UI in Plan 03)
- Protected route middleware automatically redirects unauthenticated users
- Authenticated users automatically redirected away from auth pages
- Full i18n support with useTranslations hook in any component
- Locale switching via URL (change /en to /zh-TW)

**Technical debt/limitations:**
- No email verification yet (Better Auth supports it, needs configuration)
- No password reset flow (will add in future phase)
- No OAuth providers (Better Auth supports them, but not needed for v1)
- Translation coverage incomplete (only 5 namespaces, will expand as needed)
- No locale switcher UI component yet (will add in Plan 03)

## Self-Check

Verifying all claimed artifacts exist:

**Created files:**
- ✅ lib/auth/index.ts
- ✅ lib/auth/client.ts
- ✅ app/api/auth/[...all]/route.ts
- ✅ i18n/routing.ts
- ✅ middleware.ts
- ✅ messages/en.json
- ✅ messages/zh-TW.json
- ✅ app/[locale]/layout.tsx
- ✅ app/[locale]/page.tsx
- ✅ scripts/init-auth-db.ts

**Modified files:**
- ✅ i18n/request.ts
- ✅ app/layout.tsx
- ✅ package.json
- ✅ postcss.config.mjs

**Commits:**
- ✅ aa0765a: feat(01-foundation-02): configure next-intl with locale routing and translation files
- ✅ 1b0ac35: feat(01-foundation-02): configure Better Auth and create combined middleware
- ✅ 130ea2d: fix(01-foundation-02): fix Tailwind CSS v4 PostCSS config and migrate page to locale routing

**Database verification:**
```bash
sqlite3 data/workout.db "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;"
```
✓ Better Auth tables: account, session, user, verification

**Auth API verification:**
```bash
curl http://localhost:3000/api/auth/ok
```
✓ Response: {"ok":true}

**Locale routing verification:**
```bash
curl http://localhost:3000/zh-TW | grep "<title>"
curl http://localhost:3000/en | grep "<title>"
```
✓ zh-TW: <title>健身記錄</title>
✓ en: <title>Workout Tracker</title>

## Self-Check: PASSED

All files created, all commits exist, all verification tests passed.
