# Mobile-first UI/UX Specification

Date: 2026-08-09

## Primary job

While standing in a gym, the user should be able to resume today’s workout,
record the next set, and get ready for the next set with one hand and minimal
typing. The fast path requires only exercise, load, and reps; everything else
is optional and progressively disclosed.

## Information architecture

- Today: resume active session, start quick workout, recent PRs, connection
  state.
- Workouts: chronological sessions, filters, session detail/edit.
- Exercises: bilingual search, muscle/equipment filters, custom exercise,
  detail/instructions/alternatives.
- Progress: exercise selector, exact-rep best load, estimated 1RM, volume and
  weekly set views with honest labels.
- Settings: locale, units, export, backup/help, wellness disclaimer.

## Core mobile flows

### Quick log

1. Tap “Start today” or “Resume”.
2. Search/select an exercise; show recent values immediately.
3. Render set cards with a large numeric load and reps input. The next card is
   prefilled from the last completed set and previous session.
4. Tap “Complete set”; show saved/pending state and start an optional rest
   timer. Keep the exercise in place.
5. Add another set, switch exercise, or finish session. Never require a second
   page just to save one set.

### Exercise selection/detail

Search matches canonical names and all localized aliases. Filters are chips or
a compact sheet. Detail shows primary/secondary muscles, equipment, concise
instructions, cues, precautions, alternatives, and source/license attribution;
it must not present diagnostic or treatment claims.

### Progress

Default to a single exercise and a useful time window. Always show units and
empty-state guidance. Mark “best load for 5 reps” separately from “estimated
1RM”; do not imply that a calculated metric is a medical or athletic guarantee.

## Component inventory

- `AppShell`, `MobileBottomNav`, `PageHeader`, `ConnectionBadge`;
- `PrimaryButton`, `SecondaryButton`, `IconButton`, `NumberField`, `Select`,
  `TextArea`, `SegmentedControl`, `FilterChip`;
- `WorkoutCard`, `ExercisePicker`, `ExerciseDetail`, `SetCard`, `SetTypeChip`,
  `RestTimer`, `SessionSummary`, `PRBadge`;
- `ChartCard`, `EmptyState`, `LoadingSkeleton`, `ErrorState`, `ConfirmDialog`,
  `Toast/LiveRegion`.

## Visual and interaction rules

- Use a restrained token set for surface, text, muted text, accent, success,
  warning, danger, border, spacing, and radius; support dark mode with the same
  semantic tokens.
- Interactive targets are at least 44×44 CSS px with visible focus rings.
- Prefer sticky bottom actions on mobile and avoid horizontal scrolling.
- Use `inputMode="decimal"` for load and `inputMode="numeric"` for reps;
  validate and display units beside the field.
- Preserve form input during errors and navigation; show inline validation near
  the field plus a concise live-region summary.
- Loading, saving, offline, conflict, empty, and server-error states are all
  designed rather than represented by a blank page.
- Respect `prefers-reduced-motion`; never communicate a PR by color alone.

## Responsive breakpoints

- 320–479px: one column, bottom navigation, sticky primary action.
- 480–767px: one column with wider set cards and optional two-column metrics.
- 768px+: centered content, persistent side/top navigation, charts beside
  summaries, but the same quick-log component contract.

## Localization and accessibility acceptance

- `zh-TW` and `en` have the same feature coverage and no inline user-facing
  literals.
- Dates, numbers, units, plural text, validation, and status messages are
  locale-aware.
- Every input has a programmatic label; every icon button has an accessible
  name; focus order follows the visual order; dialogs trap and restore focus.
- Contrast, keyboard operation, reduced motion, screen-reader announcements,
  and touch targets are checked at both locales and dark/light themes.

## UX acceptance metrics

- From Today to the first completed set: no more than three taps after an
  exercise is known.
- Adding a subsequent set requires no page navigation.
- A transient network failure never erases entered values.
- A user can identify whether a set is saved, queued locally, or failed without
  relying on color.
- Mobile screenshots have no horizontal overflow at 320px and 390px widths.
