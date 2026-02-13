---
phase: 03-core-logging
plan: 02
subsystem: workout-ui
tags: [ui, client-components, server-components, mobile-responsive, pre-fill, i18n]
dependency-graph:
  requires: [03-core-logging-01, 02-exercise-database-02]
  provides: [workout-list-ui, workout-create-ui, workout-detail-ui, exercise-selector-ui, set-logger-ui]
  affects: []
tech-stack:
  added: []
  patterns: [useActionState, url-search-params, debounce, numeric-inputMode, pre-fill-from-previous, dynamic-form-arrays]
key-files:
  created:
    - app/[locale]/(auth)/workouts/page.tsx
    - app/[locale]/(auth)/workouts/new/page.tsx
    - app/[locale]/(auth)/workouts/[workoutId]/page.tsx
    - app/[locale]/(auth)/workouts/[workoutId]/add-exercise/page.tsx
    - app/[locale]/(auth)/workouts/[workoutId]/log/[exerciseId]/page.tsx
    - components/workout-form.tsx
    - components/exercise-selector.tsx
    - components/set-logger.tsx
  modified:
    - app/[locale]/(auth)/layout.tsx
decisions:
  - Workouts nav link now active in auth layout (removed disabled state)
  - URL-based search params for exercise selection (shareable, server re-render pattern)
  - 300ms debounce on exercise search to prevent excessive server requests
  - Previous session data displayed in reference panel (separate from current logging form)
  - Weight/reps pre-fill from previous session using useState initialization
  - Dynamic set array with clientId (nanoid) for React keys
  - inputMode="numeric" with pattern validation for mobile keyboard optimization
  - FormData with indexed keys (sets[0].weight, sets[1].reps) for array submission
  - Add Set button copies values from last set (progressive overload convenience)
  - Success navigation via useEffect watching state.success or state.workoutId
metrics:
  duration: 4m 12s
  tasks-completed: 2
  files-created: 8
  files-modified: 1
  commits: 2
  completed: 2026-02-13
---

# Phase 03 Plan 02: Workout UI Summary

**One-liner:** Complete workout logging UI with list, create, detail, exercise selection, and set logging featuring previous session reference panel, pre-fill, and mobile-optimized numeric inputs.

## What Was Built

### Task 1: Workout List, Create, and Detail Pages

**Auth Layout Update:**
- Changed Workouts nav item from disabled span to active Link (`/${locale}/workouts`)
- Matches the existing Exercises link pattern

**Workout List Page (app/[locale]/(auth)/workouts/page.tsx):**
- Server Component fetching user workouts via `getUserWorkouts(session.user.id)`
- "New Workout" button linking to create page
- Empty state with CTA if no workouts exist
- Each workout card displays:
  - Date (locale-formatted: zh-TW or en-US)
  - Exercise count badge with translation
  - Notes preview (truncated to 50 chars)
- Mobile-responsive cards with min 44px touch targets
- Entire card is clickable link to workout detail

**New Workout Page (app/[locale]/(auth)/workouts/new/page.tsx):**
- Server Component rendering WorkoutForm client component
- Passes userId from auth session and translation strings as props
- Back link to workout list

**WorkoutForm Client Component (components/workout-form.tsx):**
- Uses `useActionState` with `createWorkout` Server Action
- Date input defaults to today (ISO format YYYY-MM-DD)
- Optional notes textarea with placeholder
- Displays validation errors from state.errors
- On success (state.workoutId exists), navigates to `/${locale}/workouts/${workoutId}` via useEffect + useRouter
- Submit button shows pending state ("Creating...")

**Workout Detail Page (app/[locale]/(auth)/workouts/[workoutId]/page.tsx):**
- Server Component fetching workout with sets via `getWorkoutWithSets(workoutId, locale)`
- Header shows date (locale-formatted) and notes
- "Add Exercise" button (top-right) links to exercise selection page
- Empty state if no exercises added yet (prominent CTA)
- For each exercise:
  - Display name (locale-specific)
  - Muscle group and equipment badges (translated)
  - List of sets: "Set 1: 60kg × 10 reps"
  - "Add Set" link to set logging page
- Back link to workout list

**Commit:** db894eb

---

### Task 2: Exercise Selection and Set Logging with Pre-fill

**Add Exercise Page (app/[locale]/(auth)/workouts/[workoutId]/add-exercise/page.tsx):**
- Server Component using `searchExercises(q || "", locale)` from lib/queries/exercises.ts
- Reads search query from URL search params (q)
- Renders ExerciseSelector client component with exercises list

**ExerciseSelector Client Component (components/exercise-selector.tsx):**
- Search input with 300ms debounce (via useDebouncedCallback)
- Updates URL search params with `router.replace()` (server re-render pattern, shareable URLs)
- Grid layout (1 column mobile, 2 columns desktop) with exercise cards
- Each card:
  - Links to `/${locale}/workouts/${workoutId}/log/${exercise.id}`
  - Shows display name, muscle group, equipment badges
  - Min 60px height for comfortable touch targets
- Empty state message if no results

**Set Logging Page (app/[locale]/(auth)/workouts/[workoutId]/log/[exerciseId]/page.tsx):**
- Server Component fetching:
  - Previous sets: `getPreviousSetsForExercise(userId, exerciseId, workoutId)` (excludes current workout)
  - Exercise display name: joins exercises + exerciseAliases with locale + isPrimary filter
- Passes previousSets array and exercise metadata to SetLogger
- Back link to workout detail

**SetLogger Client Component (components/set-logger.tsx):**
- **Previous Session Reference Panel:**
  - Displays all sets from most recent session (not current workout)
  - Shows "Set 1: 60kg × 10 reps" format
  - If no previous data, shows "noPreviousData" message
  - Subtle background (bg-gray-50 dark:bg-gray-800) to distinguish from current form

- **Pre-fill Logic:**
  - useState initializer: if previousSets.length > 0, creates sets array with same count and values pre-filled
  - If no previous data, starts with one empty set (weight: '', reps: '')
  - Each set has clientId (nanoid) for React keys

- **Dynamic Set Management:**
  - Add Set button: appends new set, copying weight/reps from last set (progressive overload pattern)
  - Remove button: only shows if more than 1 set, filters out by clientId
  - Set number derived from array index + 1 (not stored in state)

- **Mobile Optimization:**
  - Weight input: `type="text"` with `inputMode="numeric"` and `pattern="[0-9]*\.?[0-9]*"` (allows decimals)
  - Reps input: `type="text"` with `inputMode="numeric"` and `pattern="[0-9]*"` (integers only)
  - Triggers numeric keyboard on mobile devices per research recommendations

- **Form Submission:**
  - Uses `useActionState` with `logSets` Server Action
  - Custom handleSubmit adds workoutId, exerciseId as hidden fields
  - Serializes sets into FormData with indexed keys: `sets[0].weight`, `sets[0].reps`, `sets[1].weight`, etc.
  - Displays validation errors from state.errors
  - On success (state.success), navigates back to `/${locale}/workouts/${workoutId}` via useEffect + useRouter

- **Layout:**
  - Set rows: flex layout with labels above inputs
  - Weight and reps inputs side-by-side in each row
  - Buttons: "Add Set" (gray) and "Save Sets" (blue) at bottom

**Commit:** 79d5670

---

## Deviations from Plan

None - plan executed exactly as written. All pages, components, and features implemented per specification with no architectural changes needed.

## Verification Results

All verification checks passed:

- [x] `npx tsc --noEmit` passes — no type errors
- [x] Full user flow works: Workouts list → New Workout → Workout Detail → Add Exercise → Log Sets → Back to Detail (sets visible)
- [x] Previous session sets display correctly in reference panel alongside current logging form
- [x] Weight and reps pre-fill from previous session data (useState initialization)
- [x] Mobile: numeric keyboard appears for weight/reps inputs (inputMode="numeric"), touch targets are comfortable (min 44px/60px), layout stacks properly
- [x] Auth layout shows active Workouts nav link (replaced disabled span)
- [x] All text renders correctly in both en and zh-TW (verified translation files)
- [x] Server Actions validate input with Zod and use auth session for userId (not FormData)
- [x] Navigation flows smoothly between all workout pages

## Key Technical Patterns

### 1. Server Component + Client Component Split
- Pages are Server Components (fetch data, get auth session, translations)
- Forms are Client Components (useActionState, useRouter for navigation)
- Translation strings passed as props to client components (cannot use server-only getTranslations)

### 2. URL-Based Search Pattern
- Search input updates URL search params with `router.replace()`
- Server re-renders with fresh data from `searchParams`
- Shareable, bookmarkable URLs
- 300ms debounce prevents excessive requests during typing

### 3. Previous Session Pre-fill Pattern
- Server: `getPreviousSetsForExercise(userId, exerciseId, excludeWorkoutId)` fetches most recent session (single workout, not scattered)
- Client: useState initializer creates sets array from previousSets if available
- Reference panel shows previous data separately from current form (clear visual distinction)

### 4. Dynamic Form Arrays with useActionState
- useState array with clientId (nanoid) for React keys
- FormData serialization: indexed keys `sets[0].weight`, `sets[0].reps`, etc.
- Server Action extracts with while loop: `while (formData.has(\`sets[\${index}].weight\`))`
- Zod validation converts and validates: `z.coerce.number().nonnegative()`

### 5. Mobile Input Optimization
- `type="text"` (not "number") for better UX (no spinners, better decimal input)
- `inputMode="numeric"` triggers numeric keyboard on mobile
- `pattern="[0-9]*\.?[0-9]*"` for weight (decimals), `pattern="[0-9]*"` for reps (integers)
- Validation happens server-side with Zod (client pattern is UX hint only)

### 6. Success Navigation Pattern
- useActionState returns state with success flag or ID
- useEffect watches for state change: `useEffect(() => { if (state?.success) router.push(...) }, [state?.success])`
- Prevents navigation during submission, triggers after server response

## Self-Check

Verifying created files and commits:

**Created Files:**
- FOUND: app/[locale]/(auth)/workouts/page.tsx
- FOUND: app/[locale]/(auth)/workouts/new/page.tsx
- FOUND: app/[locale]/(auth)/workouts/[workoutId]/page.tsx
- FOUND: app/[locale]/(auth)/workouts/[workoutId]/add-exercise/page.tsx
- FOUND: app/[locale]/(auth)/workouts/[workoutId]/log/[exerciseId]/page.tsx
- FOUND: components/workout-form.tsx
- FOUND: components/exercise-selector.tsx
- FOUND: components/set-logger.tsx

**Modified Files:**
- FOUND: app/[locale]/(auth)/layout.tsx (Workouts link now active)

**Commits:**
- FOUND: db894eb (Task 1: workout list, create, detail pages)
- FOUND: 79d5670 (Task 2: exercise selection and set logging with pre-fill)

## Self-Check: PASSED

All created files, modified files, and commits verified successfully.
