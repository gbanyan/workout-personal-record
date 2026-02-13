---
phase: 01-foundation
plan: 03
subsystem: auth-ui
status: complete
completed: 2026-02-13
duration_minutes: 15
tags:
  - auth
  - ui
  - i18n
---

## Summary

Created user-facing authentication pages (signup, login) with bilingual support, language toggle component, protected layout, and landing page. Human verification confirmed complete Phase 1 auth flow works end-to-end.

## Tasks Completed

| # | Task | Commit |
|---|------|--------|
| 1 | Auth form component + signup/login pages | fa3a5a6 |
| 2 | Language toggle + protected layout + landing page | 6430907 |
| 3 | Human verification: auth flow + language toggle | approved |

## Key Files

### Created
- components/auth-form.tsx — Reusable auth form with Zod validation, bilingual labels
- components/language-toggle.tsx — Switches between en and zh-TW
- components/logout-button.tsx — Client component for session logout
- app/[locale]/(public)/login/page.tsx — Login page
- app/[locale]/(public)/signup/page.tsx — Signup page
- app/[locale]/(public)/layout.tsx — Public routes layout
- app/[locale]/(auth)/layout.tsx — Protected layout with session check
- app/[locale]/(auth)/workouts/page.tsx — Placeholder workouts page
- app/[locale]/page.tsx — Landing page

### Modified
- lib/db/schema.ts — Added Better Auth tables (user, session, account, verification)
- lib/auth/index.ts — Added baseURL and trustedOrigins config
- lib/auth/client.ts — Removed hardcoded localhost, use relative URLs
- app/globals.css — Fixed Tailwind v4 import syntax
- next.config.ts — Added allowedDevOrigins for remote access
- package.json — Set type to "module"

## Deviations

| # | Issue | Resolution |
|---|-------|------------|
| 1 | Better Auth tables missing from Drizzle schema | Added user, session, account, verification tables to schema.ts |
| 2 | Auth client hardcoded localhost:3000 | Removed baseURL, uses relative URLs for any origin |
| 3 | Tailwind CSS v4 uses @import not @tailwind directives | Fixed globals.css to @import "tailwindcss" |
| 4 | ESM/CJS module format warnings | Added "type": "module" to package.json |
| 5 | Remote IP blocked by Better Auth origin check | Added trustedOrigins config via env var |
| 6 | Next.js HMR recompilation loop from remote IP | Added allowedDevOrigins to next.config.ts |

## Verification

- [x] User can sign up with email and password
- [x] User can log in and stay logged in across refresh
- [x] Language toggle switches between 繁體中文 and English
- [x] Protected routes redirect unauthenticated users to login
- [x] Human verification: approved
