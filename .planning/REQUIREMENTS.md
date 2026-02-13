# Requirements: Workout Personal Record

**Defined:** 2026-02-13
**Core Value:** Users can quickly log what they did at the gym and see their progress over time

## v1 Requirements

### Exercise Database

- [ ] **EXDB-01**: User can browse pre-loaded exercise catalog (~50 common exercises with muscle groups and equipment)
- [ ] **EXDB-02**: Each exercise has a canonical name, bilingual aliases (EN/繁中), primary muscle group, and equipment type
- [ ] **EXDB-03**: User can search exercises by name in either language with partial matching
- [ ] **EXDB-04**: User can create custom exercises with name, muscle group, and equipment

### Workout Logging

- [ ] **WLOG-01**: User can create a workout session for a specific date
- [ ] **WLOG-02**: User can add exercises to a workout and log sets with weight (kg) and reps
- [ ] **WLOG-03**: User can see previous session's sets for each exercise while logging (progressive overload reference)
- [ ] **WLOG-04**: Weight and reps pre-fill from the user's most recent session for that exercise

### Progress Tracking

- [ ] **PROG-01**: User can view a searchable list of past workouts with date and exercises performed
- [ ] **PROG-02**: App automatically detects and highlights personal records (heaviest weight for a given rep count per exercise)
- [ ] **PROG-03**: User can view weight progression line chart for any exercise over time
- [ ] **PROG-04**: User can view total volume (weight x reps) trend chart over time

### Data & Account

- [ ] **ACCT-01**: User can sign up and log in with email and password
- [ ] **ACCT-02**: User session persists across browser refresh (HTTP-only cookie)
- [ ] **ACCT-03**: User can export workout history as CSV file

### UI & Internationalization

- [ ] **UI-01**: App is responsive — mobile-first for gym input, desktop-friendly for history review
- [ ] **UI-02**: User can switch between 繁體中文 and English UI language
- [ ] **UI-03**: Exercise names display in user's preferred language (via aliases)

## v2 Requirements

### Workout Logging Enhancements

- **WLOG-05**: Rest timer with auto-start and customizable duration per exercise
- **WLOG-06**: Plate calculator showing which plates to load for target weight
- **WLOG-07**: Warm-up set calculator with percentage-based progression

### Progress Tracking Enhancements

- **PROG-05**: Live PR notification banner during workout when beating a record
- **PROG-06**: Advanced PR types (volume PRs, estimated 1RM, rep PRs at specific weights)
- **PROG-07**: Body measurements tracking (weight, body fat %, circumferences)

### Data Enhancements

- **ACCT-04**: Cloud sync/backup via Turso for multi-device access
- **ACCT-05**: Data import from competitor apps (Strong, Hevy CSV formats)

## Out of Scope

| Feature | Reason |
|---------|--------|
| Computer vision / AI pose detection | Future extension, not v1. Schema has metadata fields for future AI integration |
| Workout templates / routine planning | Users chose exercise-by-exercise flow; templates are v2+ if requested |
| Social features (sharing, leaderboards) | Anti-feature — massive scope creep, dilutes personal tracking focus |
| Native mobile app | Web-first, PWA if needed later |
| Nutrition / macro tracking | Different domain; excellent dedicated apps exist (MyFitnessPal, MacroFactor) |
| AI workout generator | Liability concerns, users don't trust AI for form-critical training |
| Gamification (XP, badges, levels) | Feels patronizing to serious lifters; real PRs are the gamification |
| Video exercise demos | Expensive storage, liability risk for form instruction |
| Offline support (v1) | Server-first architecture tradeoff; documented limitation, revisit as PWA in v2+ |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| ACCT-01 | Phase 1 | Pending |
| ACCT-02 | Phase 1 | Pending |
| UI-02 | Phase 1 | Pending |
| EXDB-01 | Phase 2 | Pending |
| EXDB-02 | Phase 2 | Pending |
| EXDB-03 | Phase 2 | Pending |
| UI-03 | Phase 2 | Pending |
| WLOG-01 | Phase 3 | Pending |
| WLOG-02 | Phase 3 | Pending |
| WLOG-03 | Phase 3 | Pending |
| WLOG-04 | Phase 3 | Pending |
| UI-01 | Phase 3 | Pending |
| PROG-01 | Phase 4 | Pending |
| PROG-02 | Phase 4 | Pending |
| PROG-03 | Phase 4 | Pending |
| PROG-04 | Phase 4 | Pending |
| EXDB-04 | Phase 5 | Pending |
| ACCT-03 | Phase 5 | Pending |

**Coverage:**
- v1 requirements: 18 total
- Mapped to phases: 18/18 ✓
- Unmapped: 0

---
*Requirements defined: 2026-02-13*
*Last updated: 2026-02-13 after roadmap creation*
