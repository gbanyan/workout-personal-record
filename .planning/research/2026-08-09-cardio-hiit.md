# Cardio, HIIT, and Conditioning: Product & Engineering Brief

## 1. Overview
The goal of this brief is to outline a pragmatic approach to supporting cardio, high-intensity interval training (HIIT), and general conditioning within the existing mobile workout logger. Currently, the application is heavily optimized for strength training (reps, load, rpe). By minimally extending the schema, we can unlock support for running, cycling, swimming, rowing, and structured intervals.

## 2. Data Model Comparison

When modeling cardio and HIIT, three main approaches are commonly used:

| Approach | Description | Pros | Cons |
| :--- | :--- | :--- | :--- |
| **Session-Level** | Record total distance, total duration, and total calories as single values attached to the `workoutExercises` or `workouts` row. | Simplest UI and schema. Good for casual steady-state cardio. | Cannot represent HIIT, intervals, laps, or pace changes. |
| **Interval-Level** | Treat each interval (e.g., 30s sprint, 60s jog) as a separate entity. | Excellent for structured HIIT and Tabata. | Can clutter the UI if a steady-state run is forced into a 1-interval structure. |
| **Lap/Set-Level** | Extend the current `sets` table to represent laps (for distance) or intervals (for time/effort). | **Recommended.** Perfectly aligns with the existing schema structure (`workouts` -> `workoutExercises` -> `sets`). 1 Set = 1 Lap or 1 Interval. | Requires slightly adjusting validation rules so that "Sets" make sense for cardio (e.g. rep count is NULL). |

**Decision:** We will use the **Lap/Set-Level** model. A 5km run is represented as a single `workoutExercise` with a single `set` containing distance and duration. A 10x400m track workout is represented as 10 `sets`. A Tabata workout is represented as alternating working and recovery `sets`.

## 3. Fields & Units

To properly support these modalities, the following fields should be captured at the lap/set level:

### Core Fields (Existing in Schema)
*   **`duration_seconds`**: Essential for timers, steady-state duration, and interval lengths. (Integer)
*   **`distance`**: Essential for running, cycling, etc. (Text/Numeric)
*   **`rest_seconds`**: Essential for interval and circuit recovery. (Integer)

### New Fields Needed
*   **`distance_unit`**: (Required if distance is present). Distinguish between `km`, `mi`, `m`, `yd`.
*   **`heart_rate_avg`**: (Optional). Beats per minute. Useful for steady-state and zone training.
*   **`heart_rate_max`**: (Optional). Beats per minute. Useful for HIIT peaks.
*   **`calories`**: (Optional). Kilocalories burned per set/lap.
*   **`speed` / `pace`**: (Derived). Should *not* be stored in the DB, but calculated on the fly in the UI (Distance / Duration).

### Existing Fields Adaptation
*   **`load` / `load_unit`**: For pure cardio, `load` can default to `'0'` and `load_unit` to `'none'`.
*   **`reps`**: Should be `NULL` for time/distance based cardio.
*   **`rpe`**: (Rate of Perceived Exertion) - perfectly applies to cardio intervals (Borg scale or 1-10).

## 4. Open Datasets and Activity Types

To seed the `exercises` and `exerciseMetadata` tables without licensing issues, use authoritative open standards for activity types rather than scraping proprietary databases:

1.  **Apple HealthKit `HKWorkoutActivityType`:** [Apple Developer Docs](https://developer.apple.com/documentation/healthkit/hkworkoutactivitytype)
    *   Provides standard enums like `running`, `cycling`, `rowing`, `highIntensityIntervalTraining`, `swimming`.
2.  **Garmin FIT SDK (`Profile.xlsx`):** [Garmin Developers](https://developer.garmin.com/fit/overview/)
    *   The `Sport` and `SubSport` sheets are the de-facto industry standard for categorizing fitness activities into integers/strings.
3.  **Google Fit Activity Types:** [Google Developers](https://developers.google.com/fit/datatypes/activity)
    *   Provides integer mappings for 100+ standard activities.

**Recommendation:** Seed the `exercises` table with top-level activities mapped from Apple HealthKit (e.g., "Running", "Cycling (Indoor)", "Rowing"). The `muscleGroup` for these can be a new category: `"Cardio"` or `"Full Body"`.

## 5. Recommended MVP Schema Extension

The goal is the *smallest compatible extension*. Do not create new tables. Modify the `sets` table in `lib/db/schema.ts` slightly:

```typescript
// Proposed changes to sets table:

// 1. Add new columns
distanceUnit: text("distance_unit").default("km"), // 'km', 'mi', 'm', 'yd'
heartRateAvg: integer("heart_rate_avg"),
heartRateMax: integer("heart_rate_max"),
calories: integer("calories"),

// 2. Expand setType check
setTypeCheck: check(
  "sets_set_type_check",
  // ADDED 'interval' and 'recovery'
  sql`${table.setType} IN ('warmup', 'working', 'drop', 'failure', 'amrap', 'cooldown', 'other', 'interval', 'recovery')`
),

// 3. Add checks for new columns
distanceUnitCheck: check(
  "sets_distance_unit_check",
  sql`${table.distanceUnit} IN ('km', 'mi', 'm', 'yd')`
),
hrCheck: check(
  "sets_hr_check",
  sql`(${table.heartRateAvg} IS NULL OR ${table.heartRateAvg} > 0) AND (${table.heartRateMax} IS NULL OR ${table.heartRateMax} > 0)`
)
```

## 6. UX Flow

1.  **Selection:** User taps "Add Exercise". They select "Running" (seeded from standard types).
2.  **Type Toggle:** UI detects `muscleGroup == 'Cardio'` and switches the default set input row from `[Load] [Reps]` to `[Distance] [Time]`.
3.  **Data Entry (Steady State):** User enters Distance (e.g., 5), Unit (km), and Duration (25:00).
4.  **Data Entry (Intervals):** User adds multiple sets. 
    *   Set 1: Type `interval`, Duration 01:00. 
    *   Set 2: Type `recovery`, Duration 00:30.
5.  **Metrics Drawer:** User can tap a "More Metrics" button to reveal optional fields: Heart Rate (Avg/Max), Calories, and RPE.

## 7. Validation Rules

*   **Pace/Speed Calculation:** Only display Pace (min/km or min/mi) if *both* `distance` and `duration_seconds` are provided and `> 0`.
*   **Cardio Nulls:** For cardio, `reps` must be allowed to be `NULL`. `load` must be valid (defaults to '0' with unit 'none' to satisfy existing DB constraints without breaking migrations).
*   **Heart Rate Limits:** If provided, HR must be between 30 and 250 BPM. Max HR must be `>=` Avg HR.
*   **Duration Format:** Ensure mobile input handles `HH:MM:SS` parsing into `duration_seconds` reliably.

## 8. Acceptance Criteria

*   [ ] A user can log a steady-state run with distance (e.g., 5km) and duration (e.g., 30 mins) as a single "set".
*   [ ] A user can log a HIIT workout with alternating "interval" and "recovery" sets, utilizing only duration (e.g., 45s work, 15s rest).
*   [ ] A user can log optional HR and Calorie data per lap/set.
*   [ ] The application correctly seeds cardio activity types using standard names (e.g., Apple HealthKit defaults).
*   [ ] Database constraints successfully prevent invalid `distance_unit` strings and negative heart rates.
*   [ ] Derived metrics (Pace/Speed) are correctly calculated in the UI but not stored redundantly in the database.
