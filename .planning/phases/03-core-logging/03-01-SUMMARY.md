---
phase: 03-core-logging
plan: 01
subsystem: workout-data-layer
tags: [data-layer, server-actions, i18n, queries]
dependency-graph:
  requires: [02-exercise-database-01, 02-exercise-database-02]
  provides: [workout-queries, workout-mutations, workout-i18n]
  affects: [workout-ui]
tech-stack:
  added: []
  patterns: [server-only-queries, zod-validation, auth-session-security, revalidatePath]
key-files:
  created:
    - lib/queries/workouts.ts
    - lib/actions/workouts.ts
  modified:
    - messages/en.json
    - messages/zh-TW.json
decisions: []
metrics:
  duration: 2m 5s
  tasks-completed: 2
  files-created: 2
  files-modified: 2
  commits: 2
  completed: 2026-02-13
---

# Phase 03 Plan 01: Workout Data Layer Summary

**One-liner:** Server-only workout queries and Server Actions with Zod validation, auth session security, and bilingual i18n strings for workout logging UI.

## What Was Built

### Query Functions (lib/queries/workouts.ts)

Created three server-only query functions using Drizzle ORM:

1. **getUserWorkouts(userId)** — Returns all workouts for a user ordered by date descending, with a count of distinct exercises per workout using SQL aggregation
2. **getWorkoutWithSets(workoutId, locale)** — Fetches a single workout with all sets grouped by exercise, including locale-specific display names via exerciseAliases join
3. **getPreviousSetsForExercise(userId, exerciseId, excludeWorkoutId?)** — Returns all sets from the single most recent session (not scattered across sessions) for an exercise, using a subquery to find the most recent workout first

### Server Actions (lib/actions/workouts.ts)

Created three Server Actions with comprehensive validation and security:

1. **createWorkout(prevState, formData)** — Creates a new workout with Zod validation for date (YYYY-MM-DD regex) and optional notes. Uses auth session for userId (not FormData) for security. Returns workoutId or validation errors.
2. **logSets(prevState, formData)** — Logs multiple sets for an exercise with Zod validation for weight (non-negative number) and reps (positive integer). Extracts indexed FormData keys (sets[0].weight, sets[0].reps, etc.), generates nanoid for each set, computes setNumber from array index, and calls revalidatePath.
3. **deleteSet(prevState, formData)** — Deletes a set with validation. Revalidates the workouts path.

**Security pattern:** All Server Actions extract userId from the auth session using `auth.api.getSession({ headers: await headers() })` instead of trusting FormData. Returns "Unauthorized" if no session exists.

### Bilingual i18n Strings

Added "Workouts" namespace to both locale files with 32 identical keys covering all workout UI strings:

- Workout list UI (title, newWorkout, noWorkouts, exerciseCount)
- Workout form (date, notes, createWorkout, creating)
- Exercise selection (addExercise, selectExercise, searchExercises)
- Set logging (sets, set, weight, weightUnit, reps, addSet, removeSet, saveSets, saving)
- Previous session data (previousSession, noPreviousData, weightReps)
- General UI (back, done, today, workoutDate, setsLogged)

## Deviations from Plan

None - plan executed exactly as written. All query functions, Server Actions, and i18n strings implemented per specification with no architectural changes needed.

## Verification Results

All verification checks passed:

- [x] `npx tsc --noEmit` passes — no type errors
- [x] lib/queries/workouts.ts exports 3 query functions with server-only import
- [x] lib/actions/workouts.ts exports 3 Server Actions with 'use server' directive
- [x] Server Actions use auth session (not FormData) for userId validation
- [x] messages/en.json has Workouts namespace with 32 keys
- [x] messages/zh-TW.json has Workouts namespace with 32 keys (matching)
- [x] JSON files are valid and parse correctly
- [x] No regressions in existing code

## Self-Check

Verifying created files and commits:

**Created Files:**
- FOUND: lib/queries/workouts.ts
- FOUND: lib/actions/workouts.ts

**Modified Files:**
- FOUND: messages/en.json (Workouts namespace added)
- FOUND: messages/zh-TW.json (Workouts namespace added)

**Commits:**
- FOUND: f7ff55c (feat: create workout queries and Server Actions)
- FOUND: fd1b57f (feat: add bilingual workout translation messages)

## Self-Check: PASSED

All created files, modified files, and commits verified successfully.
