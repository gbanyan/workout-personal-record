# Smart training feature implementation contract

## Product goal

Extend the personal workout log so a user can see recent training volume by
body part, log cardio and HIIT sessions, and receive a small, explainable
suggestion for the next focus. This is descriptive training history and
planning assistance, not a readiness score, diagnosis, injury advice, or an
AI-generated training plan.

## Scope for this iteration

### Activity types

- Add `exercise_type` to the exercise catalog with `strength`, `cardio`, and
  `hiit`; existing rows default to `strength`.
- Seed gym-friendly cardio/conditioning entries: treadmill walk/run, stationary
  bike, rowing machine, elliptical, stair climber, and HIIT circuit. Give each
  bilingual aliases and a useful local guide, with no remote media dependency.
- Add optional set metrics: `distance_unit` (`km`, `mi`, `m`, `yd`), average and
  maximum heart rate, and calories. Allow `interval` and `recovery` set types.
- Preserve the existing lossless load string. Cardio uses load `0` and unit
  `none`, with reps nullable; duration and distance remain first-class fields.

### Statistics and coverage

- Add a typed, server-only query/service that returns 7-day and 28-day totals:
  workouts, completed sets, strength tonnage in kg, cardio minutes, distance,
  and per-body-part coverage.
- Count completed working-like resistance sets (`working`, `drop`, `failure`,
  `amrap`) for coverage. Primary muscles receive 1.0 estimated set and
  secondary muscles receive 0.5. Display both direct sets and estimated sets
  so the weighting is transparent.
- Exclude cardio/HIIT from resistance muscle coverage unless its seeded
  metadata explicitly names a body part; cardio still contributes to cardio
  minutes/distance statistics.
- Use safe JSON parsing for metadata and ignore malformed/missing metadata.

### Explainable recommendation

- Derive recommendations from the same 7-day coverage data plus the last
  trained date for the six broad groups used by the current catalog:
  `chest`, `back`, `shoulders`, `arms`, `legs`, `core`.
- Deterministically prefer groups with low recent estimated sets and no recent
  direct session in the configurable 48-hour recency guard. Break ties by
  lower estimated sets, then stable catalog order.
- Return 1-3 ranked suggestions, a numeric score only for sorting, and a short
  reason assembled from known facts (for example, "low recent volume" and
  "not trained in the last 48 hours"). Do not say recovered, overtrained,
  optimal, or safe.
- Cold start returns a balanced full-body / lower-volume prompt. Any query
  failure returns a static, non-crashing fallback.

### Mobile UI

- Expand the existing Progress page with summary cards, a coverage grid/bar
  visualization, and a recommendation card. Every chart has a text summary
  and an empty/partial-data state; do not rely on color alone.
- Extend the existing logger based on exercise type. Strength keeps the fast
  load/reps flow. Cardio shows duration, distance/unit, optional calories and
  heart rate. HIIT shows interval/recovery duration rows and supports repeated
  sets. Keep a sticky save action and touch-friendly controls.
- Add all new copy in both `en` and `zh-TW`; avoid fixed-height text and ensure
  the 320px viewport has no accidental horizontal overflow.

## Ownership split for worktree agents

1. **foundation-data** owns `lib/db/schema.ts`, `migrations/0004_*`, seed
   activity rows, exercise guide type extensions, and migration/data contract
   tests. It must not edit pages, components, or translation JSON.
2. **stats-engine** owns new files under `lib/training/` plus additive query
   exports in `lib/queries/progress.ts` and unit tests under `tests/training/`.
   It must not edit schema, seed, pages, components, or translations.
3. **activity-logger** owns `lib/actions/workouts.ts` additions and new
   logger components under `components/activity/`; it may update the exercise
   log page only if needed for type-specific props. It must not edit Progress
   page or translation JSON; use a documented translation-key contract.
4. **progress-dashboard** owns new dashboard components and the Progress page
   integration. It may add a single typed translation-key contract but must
   not change schema or seed data.
5. **i18n-review** owns `messages/en.json` and `messages/zh-TW.json`, adding
   only keys required by the contract and existing component props.

The main worktree will integrate branches in dependency order, resolve shared
contracts, run the full verification suite, and then start an independent
review agent against the integrated result.

## Required verification

- Migration applies to an empty DB and an existing normalized DB without
  changing old rows.
- Coverage tests include the arms-for-two-sets example and primary/secondary
  weighting.
- Cardio action validation rejects invalid units, duration, distance, and HR;
  it accepts a duration-only HIIT interval.
- UI has both locales, accessible text summaries, empty states, and no
  `load`/`reps` requirement for cardio/HIIT.
- Run lint, typecheck, tests, production build, and a dev smoke test after
  integration. Review findings must be fixed or documented before handoff.

