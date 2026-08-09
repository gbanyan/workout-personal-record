# Repo Review — Workout Personal Record

Date: 2026-08-09

## Executive assessment

The repository is a promising v1 prototype, not a production-ready personal
tracker yet. It already has Next.js App Router, Better Auth, SQLite/Drizzle,
Traditional Chinese/English messages, exercise search, workout logging, PR
views, charts, and CSV export. The core risk is not missing screens; it is
that the authorization boundary and data lifecycle are incomplete.

## Verified baseline

- `npm run lint` is broken because the script invokes `next lint`, which Next.js
  16 treats as a project path rather than a supported command.
- `npm run build` compiles and type-checks, then fails while loading
  `better-sqlite3` when the installed native binary was built for Node ABI 141
  and the current Node runtime requires ABI 147.
- `tsc --noEmit` passes in the current checkout.
- The repository contains `data/workout.db`; the database is a runtime artifact
  and should be generated/migrated or explicitly managed outside source control.
- There is no formal migration directory; the current workflow relies on
  `drizzle-kit push` and ad-hoc migration scripts.

## P0/P1 findings

### Authorization and tenant isolation

1. `getWorkoutWithSets(workoutId, locale)` looks up a workout by ID without the
   authenticated user ID. A valid session plus another workout ID can expose
   another user's workout.
2. `logSets` validates that IDs are shaped correctly but does not prove that the
   workout belongs to the current user or that the exercise is allowed for that
   user. It can write sets into another user's workout.
3. `deleteSet` checks only the set ID and has no ownership predicate.
4. `workouts.userId` and custom `exercises.userId` are not foreign keys to the
   auth user table, so deletion and referential integrity are not explicit.

All mutations and resource reads need a shared `requireSession()` plus
resource-scoped queries. Hidden form fields must never be treated as authority.
Add regression tests for cross-user read, write, delete, and export isolation.

### Data integrity and domain gaps

- `sets.weight` is an integer, preventing fractional loads common with plates
  and machines. Units are not stored.
- Set validation has no practical upper bounds, no RPE/RIR range checks, and no
  uniqueness/order constraint for set numbers.
- The current schema cannot represent session start/end, exercise order,
  supersets, warm-up/drop/failure/AMRAP set types, tempo, duration, distance,
  unilateral side, or explicit completion state.
- PR logic currently means maximum weight for an exact rep count; it is not a
  general PR/estimated-1RM model and should be labelled accordingly.
- A single workout-to-set relation loses the performed exercise order and makes
  supersets impossible to represent cleanly.

### Reproducibility and operations

- Native `better-sqlite3` must be built inside the target image/Node version;
  local `node_modules` cannot be treated as deployable.
- Add deterministic migrations, a health check, a persistent data volume,
  backup/restore documentation and a restore verification command.
- A standalone Next.js image behind a reverse proxy is the appropriate MVP for
  a single VPS/NAS. Do not introduce CRDTs or multi-node sync before the basic
  server-first workflow is reliable.

## Product and UX findings

- The current flow creates an empty workout first and then navigates into a
  second flow to add exercises. On a phone this is too many steps for the main
  use case.
- Set entry is a desktop-style row of text inputs. A mobile gym flow should
  keep the current exercise visible, prefill the previous set, support quick
  completion, rest timing, and expose advanced fields progressively.
- There is no real offline draft/queue or installable PWA shell. This should be
  staged: first add a resilient local draft and explicit online/offline state;
  only then add server sync if it proves necessary.
- All user-facing strings need one canonical message tree. The duplicate
  `messages/` and `i18n/messages/` locations risk drift.
- Use a small tokenized design system, touch targets of at least 44px, visible
  focus states, semantic labels, and tested empty/loading/error states.

## Data-source decision

Use `free-exercise-db` as the initial open seed source only after recording its
public-domain/Unlicense notice and the exact upstream revision. Treat wger as a
schema/API reference; its application code is AGPL-3.0-or-later while its
initial exercise data has separate CC-BY-SA licensing. Do not copy wger media
without checking each asset's provenance. Keep the shipped seed curated and
local rather than making runtime calls to a third-party API.

Exercise instructions are wellness information, not diagnosis or treatment.
Any guide/disclaimer must avoid medical claims and should direct users with
persistent pain or health concerns to a qualified professional.

## Exit criteria

The repo is ready for personal VPS/NAS use when the implementation has:

1. Cross-user isolation tests passing for every workout/set resource.
2. Versioned migrations and a clean install path from an empty data volume.
3. A reproducible Docker build with matching native dependencies.
4. A fast mobile logging flow with correct bilingual states and accessible
   controls.
5. JSON/CSV export, a tested backup/restore path, and explicit data-source
   attribution.
6. Passing typecheck, lint, build, unit/integration tests, and a separate review
   cycle with no unresolved P0/P1 findings.
