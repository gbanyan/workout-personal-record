---
phase: 04-progress-tracking
plan: 01
subsystem: progress-queries
tags: [data-layer, sql-window-functions, i18n, recharts]

dependency_graph:
  requires:
    - lib/db/schema.ts (sets, workouts, exercises, exerciseAliases tables)
    - lib/db/index.ts (db connection)
  provides:
    - lib/queries/progress.ts (PR detection, progression, volume queries)
    - messages/*/Progress namespace (i18n strings for progress UI)
  affects:
    - All Phase 04 UI pages (depend on these queries and i18n)

tech_stack:
  added:
    - recharts@^2.15.1 (chart visualization library)
  patterns:
    - SQL window functions (PARTITION BY for PR detection)
    - date-fns for date formatting and calculation
    - Map-based grouping for nested data structures
    - server-only import pattern

key_files:
  created:
    - lib/queries/progress.ts (3 query functions, 190 lines)
  modified:
    - package.json (added recharts dependency)
    - package-lock.json (recharts + 38 sub-packages)
    - messages/en.json (added Progress namespace, 28 keys)
    - messages/zh-TW.json (added Progress namespace, 28 keys)

decisions:
  - Used SQL window functions for PR detection (MAX OVER PARTITION BY) for efficient single-pass query
  - Grouped progression data by date, taking max weight per day for clean time-series
  - Made exerciseId optional in getVolumeTrend to support both total and per-exercise volume
  - Default to 6 months for progression, 3 months for volume (tunable via parameters)

metrics:
  duration_minutes: 33
  tasks_completed: 2
  files_created: 1
  files_modified: 4
  commits: 2
  completion_date: 2026-02-13
---

# Phase 04 Plan 01: Progress Tracking Queries Summary

**One-liner:** Server-only query functions for PR detection using SQL window functions, exercise progression time-series, volume trend aggregation, plus Recharts and bilingual Progress i18n strings.

## What Was Built

### Data Layer
Created `lib/queries/progress.ts` with 3 server-only query functions:

1. **getWorkoutHistoryWithPRs(userId, locale)** - Returns complete workout history with PR markers
   - Uses SQL window function: `MAX(weight) OVER (PARTITION BY exerciseId, reps)`
   - Compares each set's weight to max for that exercise/rep combination
   - Returns nested structure: workouts → exercises → sets (with isPR flag)
   - Properly filtered by userId and joined with locale-specific exercise names

2. **getExerciseProgression(userId, exerciseId, monthsBack=6)** - Weight progression time-series
   - Returns daily max weight for specific exercise over time period
   - Formatted date labels using date-fns (e.g., "Jan 15")
   - Sorted chronologically for direct chart consumption

3. **getVolumeTrend(userId, monthsBack=3, exerciseId?)** - Volume aggregation over time
   - Uses SQL aggregation: `SUM(weight * reps)` grouped by date
   - Optional exercise filter for per-exercise or total volume tracking
   - Returns volume + set count per date

### Dependencies
- Installed **recharts** (2.15.1) for upcoming chart components

### i18n Strings
Added complete **Progress** namespace to both locale files:
- 28 matching keys in en.json and zh-TW.json
- Covers: workout history, PR labels, chart titles, date ranges (3mo/6mo/1yr/all)
- Unit labels, formatting strings, empty states

## Verification Results

All verification checks passed:
- ✅ TypeScript compilation: no errors
- ✅ 3 exported async functions confirmed
- ✅ server-only import present
- ✅ Recharts installed and importable
- ✅ Both locale files have matching Progress keys (28 each)

## Deviations from Plan

None - plan executed exactly as written. All tasks completed without modifications.

## Task Breakdown

| Task | Name                                          | Status | Commit  |
| ---- | --------------------------------------------- | ------ | ------- |
| 1    | Install Recharts and create progress queries  | ✅     | 4c3918d |
| 2    | Add bilingual Progress i18n strings           | ✅     | 811dc47 |

## Key Technical Decisions

1. **Window functions for PR detection** - Single-pass query calculates max weight per exercise/rep combination and compares inline, avoiding multiple queries or post-processing

2. **Map-based grouping** - Follows existing pattern from `lib/queries/workouts.ts` for consistent nested data structure construction

3. **date-fns for date handling** - Existing project dependency, provides reliable date calculation (subMonths) and formatting (MMM d)

4. **Tunable time ranges** - Default to sensible periods (6mo progression, 3mo volume) but allow caller to override for flexibility

5. **Optional exercise filtering** - Volume trend supports both total workout volume and per-exercise volume with single function

## Files Modified

**Created:**
- `lib/queries/progress.ts` - 190 lines, 3 exported functions

**Modified:**
- `package.json` - Added recharts dependency
- `messages/en.json` - Added Progress namespace (28 keys)
- `messages/zh-TW.json` - Added Progress namespace (28 keys)

## Self-Check: PASSED

**Files created:**
- ✅ lib/queries/progress.ts exists and exports 3 functions

**Commits exist:**
- ✅ 4c3918d (Task 1 - progress queries + Recharts)
- ✅ 811dc47 (Task 2 - bilingual i18n)

**Key functionality:**
- ✅ getWorkoutHistoryWithPRs uses window function for PR detection
- ✅ getExerciseProgression returns time-series with date labels
- ✅ getVolumeTrend aggregates volume with optional exercise filter
- ✅ All queries filter by userId for security
- ✅ All queries use server-only import pattern
- ✅ Progress namespace in both locales with matching keys

## Next Steps

This plan provides the data foundation for Phase 04 Plan 02 (Progress UI). The next plan will build:
- Progress page with workout history list
- PR indicators on set cards
- Exercise progression charts using Recharts
- Volume trend charts

All UI components can now safely import from `lib/queries/progress.ts` and use Progress i18n strings.
