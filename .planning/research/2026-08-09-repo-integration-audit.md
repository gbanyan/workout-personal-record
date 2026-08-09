# Repository Integration Audit: Statistics, Body-Part Coverage, Smart Guidance, and HIIT/Cardio

## 1. Trace of Existing Implementation

### Schema & Migrations (`lib/db/schema.ts`, `migrations/`)
- **Exercises & Metadata**: The `exercises` table tracks `muscleGroup` and `equipment`. The `exerciseMetadata` table contains deeper specifics such as `primaryMuscles`, `secondaryMuscles`, and `movementPattern`. 
- **Sets**: The `sets` table is already prepared for HIIT and cardio: it includes `distance`, `durationSeconds`, `restSeconds`, and `reps`/`load` (which can be nullable). There are DB-level `CHECK` constraints (e.g., `sets_distance_check`, `sets_duration_check`) but no hard constraint on `movementPattern` or `muscleGroup` requiring schema migration for basic cardio support.

### Seed Exercise Metadata (`lib/db/seed.ts`, `lib/exercises/guides.ts`)
- **Seed Data**: `lib/db/seed.ts` contains an array of ~50 common strength exercises. It currently lacks explicit cardio or HIIT entries (e.g., Running, Cycling).
- **Guides**: `lib/exercises/guides.ts` enforces TypeScript types for `movementPattern` (`horizontalPush`, `verticalPush`, etc.). It also defines `equipmentLabels` which lacks cardio equipment like `treadmill` or `erg`.

### Server Actions & Queries
- **Actions (`lib/actions/workouts.ts`)**: `logSets` takes an array of sets. It parses `durationSeconds` and `distance` into the DB. It already supports nullable loads and reps, making it fully ready for time/distance based cardio logging without structural changes.
- **Queries (`lib/queries/progress.ts`, `lib/queries/exercises.ts`)**: Progress queries like `getWorkoutHistoryWithPRs` and `getVolumeTrend` focus heavily on load and volume (weight x reps). They do not currently aggregate body-part coverage, nor do they track pace or distance PRs.

### UI, Navigation, and Translations
- **Progress Page (`app/[locale]/(auth)/progress/page.tsx`)**: Shows a `VolumeTrendChart` and `WorkoutHistoryList`. No charts exist for body-part coverage or smart guidance.
- **Navigation (`app/[locale]/(auth)/layout.tsx`)**: Top-level navigation includes "Today", "Workouts", "Exercises", "Progress", and "Export".
- **Translations (`messages/en.json`, `messages/zh-TW.json`)**: Contains translation keys for muscles (`Exercises.muscleGroups`), equipment, and patterns. Will need new keys for cardio, body-parts, and guidance features.

### Tests (`tests/data/`, `tests/export/`)
- Contains test data contracts and serialization tests (`test_data_contract.py`, `serialize.test.ts`). Will need to ensure no regressions in data serialization when introducing new stats.

---

## 2. Files Likely to Change

1. **Seed & Metadata Types**
   - `lib/exercises/guides.ts` (Add `cardio` to `movementPattern`, add cardio equipment)
   - `lib/db/seed.ts` (Add cardio exercises to seed list)
2. **Data Layer**
   - `lib/queries/progress.ts` (Add `getBodyPartCoverage`, `getCardioPRs`, `getSmartGuidance`)
3. **UI Components & Pages**
   - `app/[locale]/(auth)/progress/page.tsx` (Integrate new components)
   - `components/body-part-chart.tsx` (New)
   - `components/smart-guidance-card.tsx` (New)
   - `components/cardio-stats-chart.tsx` (New)
4. **Translations**
   - `messages/en.json` (Add keys for cardio patterns, new equipment, guidance text)
   - `messages/zh-TW.json` (Mirror English additions)

---

## 3. Collision Risks for Parallel Worktree Agents

- **Translation Files (`messages/*.json`)**: High risk of JSON merge conflicts if multiple agents append keys simultaneously.
- **Queries (`lib/queries/progress.ts`)**: Medium risk if multiple agents add query functions to the same file.
- **Seed Script (`lib/db/seed.ts`)**: Low-Medium risk if agents inject exercises in the same array block.
- **UI Progress Page (`app/[locale]/(auth)/progress/page.tsx`)**: High risk if agents try to layout new sections independently.

---

## 4. Backward-Compatible Migration Strategy

1. **Database Schema**: No raw SQL migrations are strictly necessary because `sets` already handles `distance` and `durationSeconds`.
2. **Seed Data**: Injecting new exercises into `lib/db/seed.ts` is backward compatible because the script uses `ON CONFLICT DO UPDATE` based on canonical names. Old workout history won't break.
3. **Progress Queries**: Introduce new queries (`getBodyPartCoverage`, etc.) without modifying or breaking the existing `getVolumeTrend` or `getWorkoutHistoryWithPRs` return types.
4. **UI**: Append new sections to the existing Progress page safely. If data for cardio is missing for a user, components should gracefully render an empty state.

---

## 5. Recommended Implementation Split (Independent Tasks)

To avoid merge conflicts, divide the work into these parallelized/sequential tasks:

- **Task 1: Seed & Types Extension (Foundation)**
  - Update `lib/exercises/guides.ts` with new `cardio` movement patterns and equipment.
  - Add HIIT/Cardio canonical exercises to `lib/db/seed.ts`.
  - Update translation files with only the terms related to these new exercises.
  
- **Task 2: Query Layer for Stats & Guidance (Backend)**
  - Add `getBodyPartCoverage` (aggregating `primaryMuscles` x `sets` over time) to `lib/queries/progress.ts`.
  - Add `getSmartGuidance` (calculating days since last trained per muscle group).
  - Add `getCardioStats` (tracking distance/time progress).

- **Task 3: Progress UI & Visualizations (Frontend)**
  - *Dependent on Task 2 completion.*
  - Build the React components (`BodyPartChart`, `SmartGuidanceCard`).
  - Wire them into `app/[locale]/(auth)/progress/page.tsx`.
  - Finalize translation keys for the UI elements in `en.json` and `zh-TW.json`.
