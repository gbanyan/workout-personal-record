# Complete Implementation Plan

Date: 2026-08-09

## Product decision

Build a private, bilingual, mobile-first workout log for one or a small number
of authenticated users. The production MVP is a single Next.js standalone
process with a persistent SQLite database behind HTTPS on a VPS/NAS. Keep the
data model relational and exportable. Treat exercise instructions as wellness
information, not medical advice.

PWA installability and resilient local drafts are part of the mobile quality
bar. Full offline mutation sync, CRDTs, multi-node deployment, wearable
integrations, social features, AI coaching, nutrition, and video assets are
explicitly deferred until the server-first workflow is stable.

## Current gaps / priority order

1. P0: enforce user ownership for workout detail, set logging, set deletion,
   and every future mutation; add cross-user regression tests.
2. P0: replace ad-hoc schema pushes with versioned migrations and a clean empty
   volume bootstrap; remove or explicitly exclude the tracked runtime DB.
3. P0: make build/lint/dependency installation reproducible across Node and
   Linux native modules.
4. P1: evolve the model from `workout -> sets` into ordered session exercises
   and richer sets without breaking existing history.
5. P1: redesign the logging flow for one-handed phone use, quick repeat sets,
   rest timing, progressive disclosure, and complete i18n/a11y states.
6. P1: ship curated exercise metadata with exact source revision and license
   attribution; use free-exercise-db as the open seed candidate, and do not
   copy wger media without per-asset provenance.
7. P1: package standalone Docker + persistent volume + Caddy example + backup,
   restore, health, and upgrade runbook.
8. P2: add installable PWA shell and local draft queue; evaluate true offline
   sync only after observing the real VPS/NAS workflow.

## Target domain model

Keep stable canonical exercise IDs and separate localized names. Add optional
exercise metadata: instructions, cues, precautions, difficulty, movement
pattern, primary/secondary muscles, equipment, source, source revision, and
license. Keep user-created exercises isolated from system seed data.

Represent a performed session with `startedAt`, `completedAt`, timezone-aware
timestamps, notes, and optional body weight. Represent ordered session
exercises with position and optional superset key. Represent sets with a
decimal load, unit, reps, set type, RPE/RIR, rest seconds, tempo, duration,
distance, unilateral side, notes, and completion status. Optional fields must
remain optional in the quick path.

Derived metrics (volume, exact-rep best load, estimated 1RM) should be computed
from immutable set records or cached behind explicit invalidation; label an
exact-rep max as such rather than claiming it is a universal PR.

## Parallel implementation lanes

### Lane A — `data-sec`

Write scope: `lib/db/**`, `lib/auth/**`, `lib/actions/**`, `lib/queries/**`,
`scripts/**`, `data/exercises*`, migrations, attribution, and data tests.

- Add a shared session/ownership helper and resource-scoped queries.
- Add/repair foreign keys, indexes, constraints, decimal/unit-safe set fields,
  session ordering, and migration from the current schema.
- Preserve old data and deterministic seed IDs; add import normalization,
  deduplication, localization, source revision, and license metadata.
- Add JSON export alongside CSV and enforce safe file names/content types.
- Add unit/integration tests for validation, derived metrics, migrations, and
  cross-user isolation.

### Lane B — `mobile-ui`

Write scope: `app/**` page/layout/loading/error files, `components/**`,
`messages/**`, `app/globals.css`, and PWA client assets. Do not edit DB/query
or deployment files.

- Make the home screen a fast “resume/log today” entry point.
- Keep current exercise and set rows on one screen; prefill previous values;
  support complete/add/remove, rest timer, warm-up/working/drop-set labels,
  optional RPE/RIR/notes, and a clear save/offline state.
- Add exercise search/filter/detail, progress/PR views, empty/loading/error
  states, mobile bottom navigation, and a small tokenized design system.
- Keep all labels in the canonical message tree for `zh-TW` and `en`.
- Meet WCAG 2.2 AA intent: keyboard/focus, 44px touch targets, labels,
  contrast, reduced motion, live status, and no color-only meaning.
- Add manifest/service-worker shell and a conservative local draft mechanism;
  do not silently claim server sync while offline.

### Lane C — `deploy-quality`

Write scope: `Dockerfile`, `.dockerignore`, `docker-compose.yml`, `Caddyfile`,
`ops/**`, `docs/**`, `next.config.ts`, package scripts/config, CI/test config,
and deployment documentation. Avoid overlapping app/data implementation.

- Use a pinned Node image and build native dependencies in-image; produce a
  standalone Next output and run as a non-root user where practical.
- Persist SQLite data in a volume, expose only the app/reverse-proxy ports,
  provide health checks, structured bounded logs, and environment examples.
- Add SQLite-safe backup/restore commands and a restore verification checklist.
- Fix the Next 16 lint command, add typecheck/test/build scripts, and document
  Node version and clean-install requirements.
- Document Caddy/TLS, VPN-only option, secret rotation, updates, and rollback.

## Dependency order

1. Lane A schema contracts and migrations.
2. Lane B consumes the typed actions/queries and implements the logging UX.
3. Lane C can run in parallel but final Docker verification waits for Lane A's
   migration/bootstrap command and Lane B's health routes.
4. Integrate each lane into master in order A → B → C, resolving only contract
   conflicts explicitly.

## Review and verification cycle

For each lane: coding agent self-check → typecheck/unit tests → independent
Sol review agent → fix agent if findings exist. After integration:

- clean install in a fresh worktree/container;
- database bootstrap from an empty volume and migration from the existing DB;
- typecheck, lint, unit/integration tests, production build and container run;
- cross-user IDOR tests and auth cookie checks;
- mobile viewport smoke tests for both locales, keyboard/focus and reduced
  motion checks;
- backup, restore, and export/import round trip;
- final Sol review with P0/P1 exit gate.

No lane is considered complete with unresolved P0/P1 findings, a failing build,
or a migration that cannot be replayed on an empty data volume.

## Evidence and references

See `REVIEW.md`, `research/exercise-data.md`, `research/exercise-guide.md`, and
`research/self-hosting.md`. The implementation should retain exact source URLs
and attribution in the repository. Important upstream references include
free-exercise-db (public-domain/Unlicense), wger's separately licensed exercise
data, WHO/CDC activity guidelines, ACSM's 2026 resistance-training position
stand, Next.js self-hosting guidance, SQLite Online Backup API, and Caddy's
reverse-proxy/automatic HTTPS documentation.
