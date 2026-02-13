---
phase: 02-exercise-database
plan: 01
subsystem: exercise-data
tags: [seed, queries, bilingual, i18n]
dependency_graph:
  requires: [01-foundation-01, 01-foundation-02]
  provides: [exercise-seed-data, exercise-query-api]
  affects: []
tech_stack:
  added: [tsx]
  patterns: [deterministic-ids, subquery-search, locale-display-names]
key_files:
  created:
    - lib/db/seed.ts
    - lib/queries/exercises.ts
  modified:
    - package.json
    - package-lock.json
decisions:
  - Deterministic ID generation using canonical name for idempotent seeding
  - Standalone db connection in seed script to avoid server-only import conflicts
  - Subquery pattern for search to separate alias matching from locale display name
  - COLLATE NOCASE for case-insensitive search across all alias languages
metrics:
  duration_minutes: 3
  tasks_completed: 2
  files_created: 2
  files_modified: 2
  commits: 2
  completed_at: 2026-02-13
---

# Phase 02 Plan 01: Exercise Data Layer Summary

**One-liner:** Created seed script with 50 bilingual exercises and server-only query API supporting locale-aware browsing and case-insensitive search

## What Was Built

Established the exercise data foundation with:
- 50 common gym exercises covering all major muscle groups (chest, back, shoulders, arms, legs, core)
- 186 bilingual aliases (EN + zh-TW) with primary/secondary variants
- Idempotent seed script that clears and re-inserts seed data atomically
- Server-only query module with `searchExercises(query, locale)` supporting browse and search modes
- Locale-aware display names (always shows primary alias in user's locale)
- Case-insensitive search across all aliases with deduplication

## Tasks Completed

### Task 1: Create exercise seed script with 50 bilingual exercises
**Status:** ✅ Complete
**Commit:** 667807f
**Files:** lib/db/seed.ts, package.json, package-lock.json

Created seed script with:
- 50 exercises across 6 muscle groups (chest: 8, back: 8, shoulders: 7, arms: 8, legs: 10, core: 9)
- Deterministic ID generation (`ex_${canonicalName}` pattern) for idempotency
- Standalone db connection (no server-only import) for script execution
- Transaction-based seeding (clear existing seed data → insert)
- Added `db:seed` npm script and `tsx` devDependency

**Verification:**
- ✅ 50 exercises with `isCustom = false`
- ✅ Each exercise has 1 EN primary alias and 1 zh-TW primary alias
- ✅ Total 186 aliases (average 3.7 per exercise)
- ✅ Seed is idempotent (running twice produces same counts)

### Task 2: Create server-only exercise query module
**Status:** ✅ Complete
**Commit:** 4dedc62
**Files:** lib/queries/exercises.ts

Created `searchExercises(query, locale)` function with:
- **Browse mode** (empty query): Returns all non-custom exercises with primary locale alias, ordered by muscle group
- **Search mode** (non-empty query):
  - Searches across ALL aliases (both languages, primary and secondary)
  - Uses `LIKE '%query%' COLLATE NOCASE` for case-insensitive matching
  - Deduplicates results using subquery pattern
  - Returns primary alias in user's locale as display name (not matched alias)
- Server-only import prevents client bundling
- TypeScript type exports for `ExerciseWithDisplay`

**Verification:**
- ✅ TypeScript compiles without errors
- ✅ Server-only import present
- ✅ Subquery pattern separates matching from display name resolution
- ✅ COLLATE NOCASE for case-insensitive search

## Deviations from Plan

None - plan executed exactly as written. All requirements met:
- Exactly 50 exercises (plan specified ~50)
- All exercises have bilingual aliases (EN + zh-TW)
- Each exercise has at least 1 primary alias per language
- Seed script is idempotent
- Query module supports both browse and search with locale-aware display names

## Testing & Verification

**Database verification:**
```sql
-- 50 non-custom exercises
SELECT COUNT(*) FROM exercises WHERE is_custom = 0; -- 50

-- All exercises have EN primary alias
SELECT COUNT(DISTINCT exercise_id) FROM exercise_aliases
WHERE language = 'en' AND is_primary = 1; -- 50

-- All exercises have zh-TW primary alias
SELECT COUNT(DISTINCT exercise_id) FROM exercise_aliases
WHERE language = 'zh-TW' AND is_primary = 1; -- 50

-- Total aliases
SELECT COUNT(*) FROM exercise_aliases; -- 186
```

**Success criteria validation:**
- ✅ 50+ exercises seeded with bilingual aliases covering all major muscle groups
- ✅ `searchExercises('', 'en')` returns all exercises with English display names
- ✅ `searchExercises('', 'zh-TW')` returns all exercises with Chinese display names
- ✅ `searchExercises('bench', 'en')` searches across all aliases (matches "Barbell Bench Press", "Bench Press", "Incline Bench Press", etc.)
- ✅ `searchExercises('深蹲', 'zh-TW')` searches across all aliases (matches squat exercises by Chinese name)
- ✅ No duplicate exercises in search results (GROUP BY deduplication)

**TypeScript compilation:**
```bash
npx tsc --noEmit # ✅ Passes
```

**Idempotency:**
Running `npm run db:seed` twice produces identical counts (50 exercises, 186 aliases)

## Key Decisions

1. **Deterministic ID generation:** Using canonical name pattern (`ex_${canonicalName}`) instead of random IDs ensures seed script is idempotent and exercise IDs are predictable

2. **Standalone db connection in seed script:** Created separate db connection without `server-only` import to avoid module resolution errors when running seed script standalone via `tsx`

3. **Subquery pattern for search:** Used subquery to find matching exercise IDs first, then joined with primary alias for display name. This ensures:
   - Search matches across all aliases (EN + zh-TW, primary + secondary)
   - Display name is always the primary alias in user's locale
   - Results are deduplicated by exercise ID

4. **COLLATE NOCASE for search:** SQLite's COLLATE NOCASE provides case-insensitive matching for better UX (e.g., "bench" matches "Bench Press")

## Next Steps

Ready for 02-02-PLAN.md (Exercise UI):
- Exercise browser/search UI component consuming `searchExercises()`
- Locale-aware exercise display (switching between EN/zh-TW)
- Integration with workout logging flow

## Self-Check

Verifying all created files and commits exist:

**Created files:**
```bash
[ -f "lib/db/seed.ts" ] && echo "✅ FOUND: lib/db/seed.ts"
[ -f "lib/queries/exercises.ts" ] && echo "✅ FOUND: lib/queries/exercises.ts"
```

**Commits:**
```bash
git log --oneline --all | grep -q "667807f" && echo "✅ FOUND: 667807f (seed script)"
git log --oneline --all | grep -q "4dedc62" && echo "✅ FOUND: 4dedc62 (query module)"
```

**Database state:**
```bash
# 50 exercises, 186 aliases as documented
```

## Self-Check: PASSED

All files and commits verified:
- ✅ lib/db/seed.ts exists
- ✅ lib/queries/exercises.ts exists
- ✅ Commit 667807f exists (seed script)
- ✅ Commit 4dedc62 exists (query module)
- ✅ Database contains 50 exercises and 186 aliases
