# Independent review: smart training, cardio, and HIIT

Reviewed the integrated feature range `0c0a2e9..a3bee0b` against `.planning/implementation/2026-08-09-smart-training.md`. `master` and `review-smart-training` both point to `a3bee0b`, so the literal branch diff is empty.

## Findings

### High — Cardio/HIIT validation is bypassable by forging `activityType`

- **Evidence:** `lib/actions/workouts.ts:60,80-124,279` selects the validation branch from the submitted form field. `lib/queries/workouts.ts:348-358` verifies exercise visibility but reads only its ID, then `lib/queries/workouts.ts:400-425` persists the already-validated payload without comparing it to `exercises.exercise_type`. A request for a cardio exercise can submit `activityType=strength` and save a completed set with no positive duration or distance; the inverse can save interval/recovery semantics against a strength exercise.
- **Recommendation:** Resolve the owned/visible exercise and its `exerciseType` server-side in the write transaction, validate using that value, reject mismatches, and enforce type-appropriate `setType`, load/unit, reps, and duration/distance rules. Add action tests that forge both directions.

### Medium — Logger page can disclose another user's custom exercise metadata

- **Evidence:** `app/[locale]/(auth)/workouts/[workoutId]/log/[exerciseId]/page.tsx:33-49` reads the exercise name, muscle group, and type using only `exercises.id`. The write query correctly applies `is_custom = false OR user_id = currentUser` at `lib/queries/workouts.ts:348-358`, but the page read does not.
- **Recommendation:** Use the existing user-scoped exercise query (and verify workout ownership before rendering) or apply the same visibility predicate to the page query. Return not-found for inaccessible resources.

### Medium — Explicit cardio/HIIT muscle metadata never contributes to coverage

- **Evidence:** The contract permits cardio/HIIT coverage when seeded metadata explicitly names a body part. `lib/training/analytics.ts:99-102` totals cardio metrics and immediately continues, so `mappedBodyParts()` at line 108 is unreachable for every cardio/HIIT row even though `lib/training/parsing.ts:167-191` parses explicit metadata.
- **Recommendation:** Keep cardio tonnage excluded, but process resistance coverage for non-strength rows only when `mappedBodyParts(row).hasExplicitMetadata` is true. Add a positive test for an explicitly mapped cardio/HIIT activity and retain the existing empty-metadata exclusion test.

### Medium — Server-side save failures have no visible mobile UI message

- **Evidence:** `components/activity/activity-logger.tsx:192-194` records an action failure only as `status="error"`. The HIIT and cardio renders at lines `218-220` and `256-258` display client validation errors and success only; the translated `saveError` strings declared at lines 44 and 63 are never rendered.
- **Recommendation:** Render a localized `role="alert"`/live status for action failures (preferably using a safe mapped action result), preserve entered rows, and cover the rejection path with a component test.

## Areas with no finding

- **Migration/data persistence:** No actionable issue found. The migration preserves legacy set values while adding defaults and constraints; the empty/upgrade/security data suite passed.
- **User write isolation:** No additional issue found in the action/query write path; workout ownership and exercise visibility are checked transactionally.
- **i18n catalog wiring:** No missing locale keys found. English and zh-TW each contain 426 leaf keys with identical key sets.
- **Mobile layout:** No additional actionable static issue found in the inspected touch targets, sticky actions, and responsive grid classes. A runtime 320px smoke check was not possible in this environment.

## Verification

- `pytest tests/data/test_data_contract.py`: **10 passed**
- `npm test -- tests/training/analytics.test.ts tests/data/activity-guides.test.ts`: **6 passed**
- `npm run typecheck`: **passed**
- `npm run lint`: **passed**
- Locale key parity script: **426/426; no missing keys**
- `npm run build`: application compilation and TypeScript passed, but page-data collection could not load `better-sqlite3`. The host exposes Node `26.7.0`, while the repository requires Node `24.18.x`; native dependency installation also failed for that unsupported runtime. Re-run the production build and dev/320px smoke test under the declared Node version.

## Resolution

All four findings were addressed after review:

- `logSetsForUser` now verifies the submitted activity type against the catalog row inside the ownership transaction.
- The logger page applies the same public-or-current-user custom exercise visibility predicate.
- Analytics keeps cardio/HIIT minutes and distance while allowing explicit muscle metadata to contribute to coverage; a positive HIIT test was added.
- Activity save failures now render the localized `saveError` through the existing alert component without clearing entered rows.

Post-fix verification: typecheck, lint, and the full 11-test suite pass; the Docker production build and dev smoke test pass under the supported Linux native SQLite environment.

## Follow-up review of `c670386`

- **PASS — Transaction rejects activity type mismatches.** `lib/queries/workouts.ts:352-371` reads the visible exercise's catalog type and returns `activity_type_mismatch` when it differs from the submitted type. This occurs before either workout-exercise or set insertion at lines 394 and 411. The action supplies the validated submitted type, and typecheck confirms the updated call contract.
- **PASS — Custom exercise reads are user-scoped.** `app/[locale]/(auth)/workouts/[workoutId]/log/[exerciseId]/page.tsx:49-59` applies the public-or-current-user predicate and calls `notFound()` when no visible exercise is returned, so inaccessible exercise IDs do not render the logger.
- **FAIL (Medium) — Real HIIT intervals still do not contribute explicit metadata coverage.** `lib/training/analytics.ts:107` rejects any set not in the strength-oriented working-like set list before the explicit-metadata check at line 110. The real logger submits HIIT work as `setType="interval"` (`components/activity/activity-logger.tsx:173`), but the new test at `tests/training/analytics.test.ts:115` leaves the helper default of `working`. A production-shaped 30-second HIIT interval with explicit `Legs` metadata returned `{directSets:0, estimatedSets:0, cardioMinutes:0.5, strengthTonnageKg:0}`. Recommendation: treat completed HIIT `interval` sets as coverage-eligible only when explicit metadata exists (keep `recovery` excluded), and update the test to use `setType: "interval"`; continue excluding the row from strength tonnage.
- **PASS — Save failures render a localized alert.** `components/activity/activity-logger.tsx:193` inserts the activity-specific translated `saveError` into the error list, which renders through `role="alert"` at line 269 while preserving entered rows.

Follow-up verification:

- `npm test -- tests/training/analytics.test.ts`: **6 passed**, but the added HIIT test does not reproduce the logger's `interval` set type.
- Production-shaped inline analytics smoke check: **failed coverage expectation** with 0 direct/estimated sets; cardio minutes remained 0.5 and strength tonnage remained 0.
- `npm run typecheck`: **passed**.
- `npm run lint`: **passed**.

## Final follow-up

The remaining HIIT follow-up failure was fixed: completed `interval` rows with explicit muscle metadata now contribute to body-part coverage, while `recovery` rows remain excluded and HIIT still contributes zero strength tonnage. The regression test now uses the production-shaped `interval` set type.

Final verification: typecheck, lint, all 11 tests, Docker production build, and authenticated dev smoke routes pass.

- **FINAL PASS (`3fe049f`)** — A production-shaped explicit-metadata HIIT `interval` plus `recovery` produced 1 direct/estimated body-part set (interval only), 0.75 cardio minutes for 30s + 15s, and 0 strength tonnage; `npm test -- tests/training/analytics.test.ts` passed all 6 tests.
