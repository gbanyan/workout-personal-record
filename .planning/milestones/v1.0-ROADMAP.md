# Roadmap: Workout Personal Record

## Overview

This roadmap delivers a bilingual workout tracking application in five phases, starting with foundational infrastructure (database schema, authentication, i18n), building core logging capabilities with automatic PR detection, adding progress visualization, and finishing with user customization features. The structure prioritizes getting the core logging flow fast and correct before layering on analytics and enhancements.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Foundation** - Database schema, authentication, and i18n infrastructure
- [x] **Phase 2: Exercise Database** - Bilingual exercise catalog with search
- [x] **Phase 3: Core Logging** - Fast workout and set logging with history reference
- [x] **Phase 4: Progress Tracking** - Workout history, PR detection, and visualization
- [x] **Phase 5: Extensions** - Custom exercises and data export

## Phase Details

### Phase 1: Foundation
**Goal**: Infrastructure and authentication ready for bilingual workout tracking
**Depends on**: Nothing (first phase)
**Requirements**: ACCT-01, ACCT-02, UI-02
**Success Criteria** (what must be TRUE):
  1. User can sign up with email and password
  2. User can log in and stay logged in across browser refresh
  3. App supports language toggle between 繁體中文 and English
  4. Database schema exists with canonical exercise IDs, aliases table, and workout tables
  5. SQLite is configured with WAL mode and foreign keys enabled
**Plans**: 3 plans

Plans:
- [x] 01-01-PLAN.md -- Project scaffold + database schema with WAL mode
- [x] 01-02-PLAN.md -- i18n infrastructure + Better Auth configuration
- [x] 01-03-PLAN.md -- Auth UI pages + language toggle + integration

### Phase 2: Exercise Database
**Goal**: Users can browse and search bilingual exercise catalog
**Depends on**: Phase 1
**Requirements**: EXDB-01, EXDB-02, EXDB-03, UI-03
**Success Criteria** (what must be TRUE):
  1. User can browse ~50 pre-loaded exercises with muscle groups and equipment
  2. Each exercise displays in user's preferred language (繁體中文 or English)
  3. User can search exercises by name in either language with partial matching
  4. Exercise names are consistent across sessions (canonical IDs prevent fragmentation)
**Plans**: 2 plans

Plans:
- [x] 02-01-PLAN.md -- Seed ~50 bilingual exercises + server-only query module
- [x] 02-02-PLAN.md -- Exercise browsing page with bilingual search UI

### Phase 3: Core Logging
**Goal**: Users can log workouts quickly (<10 seconds per exercise)
**Depends on**: Phase 2
**Requirements**: WLOG-01, WLOG-02, WLOG-03, WLOG-04, UI-01
**Success Criteria** (what must be TRUE):
  1. User can create a workout session for a specific date
  2. User can add exercises to workout and log sets with weight and reps
  3. User sees previous session's sets for each exercise while logging (progressive overload reference)
  4. Weight and reps pre-fill from user's most recent session for that exercise
  5. Logging UI is mobile-responsive and works smoothly on phone screen
**Plans**: 2 plans

Plans:
- [x] 03-01-PLAN.md -- Workout queries, Server Actions, and bilingual i18n messages
- [x] 03-02-PLAN.md -- Workout logging UI with exercise selection and set pre-fill

### Phase 4: Progress Tracking
**Goal**: Users can see their progress over time with automatic PR detection
**Depends on**: Phase 3
**Requirements**: PROG-01, PROG-02, PROG-03, PROG-04
**Success Criteria** (what must be TRUE):
  1. User can view searchable list of past workouts with dates and exercises
  2. App automatically highlights personal records (heaviest weight for given rep count per exercise)
  3. User can view weight progression line chart for any exercise over time
  4. User can view total volume trend chart showing progress
**Plans**: 2 plans

Plans:
- [x] 04-01-PLAN.md -- Progress queries (PR detection, exercise progression, volume trend) + Recharts + i18n
- [x] 04-02-PLAN.md -- Progress dashboard UI with workout history, PR badges, and charts

### Phase 5: Extensions
**Goal**: Users can customize exercise catalog and export their data
**Depends on**: Phase 4
**Requirements**: EXDB-04, ACCT-03
**Success Criteria** (what must be TRUE):
  1. User can create custom exercises with name, muscle group, and equipment
  2. Custom exercises work identically to pre-loaded exercises (same logging, PRs, charts)
  3. User can export complete workout history as CSV file
**Plans**: 2 plans

Plans:
- [x] 05-01-PLAN.md -- Custom exercise creation (schema, Server Action, form UI)
- [x] 05-02-PLAN.md -- CSV export (PapaParse, export query, download UI)

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4 → 5

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation | 3/3 | ✓ Complete | 2026-02-13 |
| 2. Exercise Database | 2/2 | ✓ Complete | 2026-02-13 |
| 3. Core Logging | 2/2 | ✓ Complete | 2026-02-13 |
| 4. Progress Tracking | 2/2 | ✓ Complete | 2026-02-13 |
| 5. Extensions | 2/2 | ✓ Complete | 2026-02-13 |

---
*Roadmap created: 2026-02-13*
*Coverage: 18/18 v1 requirements mapped*
