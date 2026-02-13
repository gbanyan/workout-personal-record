# Architecture Research

**Domain:** Workout/Fitness Tracking Application
**Researched:** 2026-02-13
**Confidence:** HIGH

## Standard Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    Presentation Layer (React)                │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐    │
│  │  Workout │  │ Exercise │  │ History  │  │  Charts  │    │
│  │   Pages  │  │  Catalog │  │   View   │  │   View   │    │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘    │
│       │             │              │              │          │
│       └─────────────┴──────────────┴──────────────┘          │
│                             ↓                                │
├─────────────────────────────────────────────────────────────┤
│                   Application Layer (Server)                 │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────────────────────────────────────────────┐   │
│  │           Server Actions / API Routes                │   │
│  │  (Validation, Auth, Business Logic)                  │   │
│  └────────────────────┬─────────────────────────────────┘   │
│                       ↓                                      │
├─────────────────────────────────────────────────────────────┤
│                    Data Access Layer                         │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐    │
│  │ Exercise │  │ Workout  │  │   User   │  │   PR     │    │
│  │ Queries  │  │ Queries  │  │ Queries  │  │ Queries  │    │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘    │
│       └─────────────┴──────────────┴──────────────┘          │
│                             ↓                                │
├─────────────────────────────────────────────────────────────┤
│                      Persistence Layer                       │
│  ┌─────────────────────────────────────────────────────┐    │
│  │            SQLite (WAL mode, FK enabled)            │    │
│  └─────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Typical Implementation |
|-----------|----------------|------------------------|
| **Pages (App Router)** | URL routing, layout composition, data loading orchestration | `app/*/page.tsx` with async Server Components |
| **Server Actions** | Mutations, form handling, validation, auth checks | `"use server"` functions, zod validation |
| **Data Access Layer** | Database queries, transactions, type-safe data fetching | Query functions using better-sqlite3 or similar |
| **Database (SQLite)** | Persistence, referential integrity, constraints | SQLite with WAL mode, foreign keys enabled |
| **Client Components** | Interactive UI, form state, optimistic updates | `"use client"` components using useActionState |

## Recommended Project Structure

```
workout-personal-record/
├── app/                           # Next.js App Router
│   ├── (auth)/                    # Route group for auth-required pages
│   │   ├── workouts/
│   │   │   ├── new/
│   │   │   │   ├── page.tsx       # New workout page
│   │   │   │   └── _components/   # Private: Workout form components
│   │   │   ├── [id]/
│   │   │   │   ├── page.tsx       # Workout detail/edit
│   │   │   │   └── _components/   # Private: Set entry, exercise picker
│   │   │   └── page.tsx           # Workout history list
│   │   ├── exercises/
│   │   │   ├── page.tsx           # Exercise catalog browser
│   │   │   └── _components/       # Private: Exercise cards, filters
│   │   ├── stats/
│   │   │   ├── page.tsx           # Charts and PR dashboard
│   │   │   └── _components/       # Private: Chart components
│   │   └── layout.tsx             # Shared auth layout (nav, header)
│   ├── (public)/                  # Route group for public pages
│   │   ├── login/
│   │   │   └── page.tsx
│   │   └── register/
│   │       └── page.tsx
│   ├── api/                       # API routes (if needed beyond Server Actions)
│   │   └── auth/                  # Auth callbacks (e.g., OAuth)
│   │       └── [...nextauth]/
│   │           └── route.ts
│   ├── layout.tsx                 # Root layout (html, body, providers)
│   └── page.tsx                   # Landing page
│
├── lib/                           # Shared utilities and core logic
│   ├── db/
│   │   ├── index.ts               # Database connection, setup, migrations
│   │   ├── schema.sql             # Database schema definition
│   │   └── seed.ts                # Seed data (exercise catalog)
│   ├── queries/                   # Data access layer
│   │   ├── exercises.ts           # Exercise CRUD, search by muscle/equipment
│   │   ├── workouts.ts            # Workout session CRUD
│   │   ├── sets.ts                # Set logging, PR detection
│   │   └── users.ts               # User profile queries
│   ├── actions/                   # Server Actions (mutations)
│   │   ├── workouts.ts            # createWorkout, updateWorkout, deleteWorkout
│   │   ├── sets.ts                # logSet, updateSet, deleteSet
│   │   └── exercises.ts           # createExercise (admin/custom)
│   ├── validations/               # Zod schemas for input validation
│   │   ├── workout.ts
│   │   ├── set.ts
│   │   └── exercise.ts
│   ├── auth/                      # Authentication utilities
│   │   ├── config.ts              # Auth.js/NextAuth config
│   │   └── session.ts             # Session helpers
│   └── utils/                     # General utilities
│       ├── date.ts                # Date formatting, timezone handling
│       ├── i18n.ts                # Internationalization (繁體中文/English)
│       └── pr-detection.ts        # Personal record calculation logic
│
├── components/                    # Globally shared UI components
│   ├── ui/                        # Base components (button, input, card)
│   ├── forms/                     # Form components (SetEntryForm, etc.)
│   └── charts/                    # Chart wrappers (recharts/chartjs)
│
├── types/                         # TypeScript type definitions
│   ├── database.ts                # Database schema types
│   ├── api.ts                     # API response types
│   └── index.ts                   # Re-exports
│
├── public/                        # Static assets
│   └── exercises/                 # Exercise images/icons
│
├── data/                          # SQLite database file location
│   └── workout.db                 # SQLite database (gitignored)
│
└── migrations/                    # Database migrations
    ├── 001_initial.sql
    ├── 002_add_pr_cache.sql
    └── ...
```

### Structure Rationale

- **Route groups `(auth)` and `(public)`:** Organize routes by authentication requirement without affecting URLs. Allows different layouts for authenticated vs public pages.
- **Private folders `_components/`:** Colocate route-specific UI components directly with their pages. Prevents accidental routing and improves discoverability.
- **`lib/` for shared logic:** Centralizes business logic, database access, and utilities. Clear separation between presentation (app/) and logic (lib/).
- **`lib/queries/` vs `lib/actions/`:** Queries are read operations (used in Server Components). Actions are write operations (Server Actions called from Client Components with useActionState).
- **`lib/validations/`:** Single source of truth for input validation schemas. Shared between Server Actions and potentially client-side forms.
- **`data/` for SQLite file:** Keeps database file separate from source code. Easily excluded from version control.
- **`migrations/` for schema changes:** Track database schema evolution. Numbered files ensure sequential application.

## Architectural Patterns

### Pattern 1: Server Components for Data Fetching

**What:** Async Server Components fetch data directly from the database without API routes.

**When to use:** All read-heavy pages (workout history, exercise catalog, stats dashboard).

**Trade-offs:**
- PRO: No client-side loading states, automatic request deduplication, reduced client bundle
- PRO: Data fetched close to source (server-side SQLite), no network round-trip
- CON: No client-side caching (but can use Next.js Data Cache with revalidation)

**Example:**
```typescript
// app/(auth)/workouts/page.tsx
import { getRecentWorkouts } from '@/lib/queries/workouts'

export default async function WorkoutsPage() {
  const workouts = await getRecentWorkouts()

  return (
    <div>
      <h1>Workout History</h1>
      <WorkoutList workouts={workouts} />
    </div>
  )
}

// lib/queries/workouts.ts
import { db } from '@/lib/db'

export function getRecentWorkouts(limit = 20) {
  return db.query(`
    SELECT id, date, duration_minutes, notes
    FROM workouts
    WHERE user_id = ?
    ORDER BY date DESC
    LIMIT ?
  `, [userId, limit])
}
```

### Pattern 2: Server Actions with useActionState for Mutations

**What:** Use Server Actions for mutations, handle in Client Components with React 19's useActionState hook.

**When to use:** All form submissions (logging sets, creating workouts, updating exercises).

**Trade-offs:**
- PRO: Built-in pending states, error handling, progressive enhancement
- PRO: Type-safe with TypeScript, no need for separate API routes
- CON: Requires Client Component for interactive form state
- CON: Return values must be serializable (no Date objects, use ISO strings)

**Example:**
```typescript
// lib/actions/sets.ts
"use server"
import { z } from 'zod'
import { db } from '@/lib/db'
import { logSetSchema } from '@/lib/validations/set'
import { detectPR } from '@/lib/utils/pr-detection'

export async function logSet(prevState: any, formData: FormData) {
  // Validate input
  const parsed = logSetSchema.safeParse({
    exerciseId: formData.get('exerciseId'),
    weight: Number(formData.get('weight')),
    reps: Number(formData.get('reps')),
  })

  if (!parsed.success) {
    return { success: false, errors: parsed.error.flatten().fieldErrors }
  }

  const { exerciseId, weight, reps } = parsed.data

  // Insert set
  const result = db.query(`
    INSERT INTO sets (workout_id, exercise_id, weight, reps)
    VALUES (?, ?, ?, ?)
    RETURNING *
  `, [workoutId, exerciseId, weight, reps])

  // Check for PR
  const isPR = await detectPR(exerciseId, weight, reps)

  return { success: true, data: result, isPR }
}

// app/(auth)/workouts/[id]/_components/SetEntryForm.tsx
"use client"
import { useActionState } from 'react'
import { logSet } from '@/lib/actions/sets'

export function SetEntryForm() {
  const [state, formAction, isPending] = useActionState(logSet, null)

  return (
    <form action={formAction}>
      {/* Form fields */}
      <button disabled={isPending}>
        {isPending ? 'Saving...' : 'Log Set'}
      </button>
      {state?.isPR && <div>🎉 Personal Record!</div>}
    </form>
  )
}
```

### Pattern 3: Database Access Layer with Type Safety

**What:** Centralized query functions in `lib/queries/` that return typed results.

**When to use:** All database access. Never write raw SQL in page components.

**Trade-offs:**
- PRO: Single source of truth for queries, easier to test and optimize
- PRO: Type safety across application (TypeScript infers return types)
- CON: Extra abstraction layer (but worth it for maintainability)

**Example:**
```typescript
// lib/queries/exercises.ts
import { db } from '@/lib/db'
import type { Exercise } from '@/types/database'

export function getExerciseById(id: string): Exercise | null {
  return db.query(`
    SELECT id, name, muscle_group, equipment, aliases
    FROM exercises
    WHERE id = ?
  `, [id])[0] ?? null
}

export function searchExercisesByMuscleGroup(muscleGroup: string): Exercise[] {
  return db.query(`
    SELECT id, name, muscle_group, equipment
    FROM exercises
    WHERE muscle_group = ?
    ORDER BY name ASC
  `, [muscleGroup])
}

// Usage in Server Component
import { getExerciseById } from '@/lib/queries/exercises'

const exercise = await getExerciseById(params.id) // Typed as Exercise | null
```

### Pattern 4: Exercise Catalog Normalization

**What:** Canonical exercise names with aliases in separate table to prevent data fragmentation.

**When to use:** Exercise catalog design to ensure consistent naming and PR tracking.

**Trade-offs:**
- PRO: Prevents "Bench Press" vs "Barbell Bench" data fragmentation
- PRO: Supports search by multiple names while maintaining single source of truth
- CON: Slightly more complex queries (JOIN with aliases table)

**Example:**
```typescript
// Database schema
CREATE TABLE exercises (
  id TEXT PRIMARY KEY,
  canonical_name TEXT NOT NULL UNIQUE,  -- Official name
  muscle_group TEXT NOT NULL,
  equipment TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE exercise_aliases (
  id TEXT PRIMARY KEY,
  exercise_id TEXT NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
  alias TEXT NOT NULL UNIQUE,           -- Alternative names
  language TEXT NOT NULL                -- 'zh-TW' or 'en'
);

// Query with alias support
export function searchExercises(searchTerm: string): Exercise[] {
  return db.query(`
    SELECT DISTINCT e.id, e.canonical_name, e.muscle_group, e.equipment
    FROM exercises e
    LEFT JOIN exercise_aliases ea ON e.id = ea.exercise_id
    WHERE e.canonical_name LIKE ? OR ea.alias LIKE ?
    ORDER BY e.canonical_name ASC
  `, [`%${searchTerm}%`, `%${searchTerm}%`])
}
```

### Pattern 5: SQLite Configuration for Next.js

**What:** Enable WAL mode and foreign keys for concurrency and data integrity.

**When to use:** Database initialization (before any queries).

**Trade-offs:**
- PRO: WAL mode allows concurrent reads and writes (critical for web apps)
- PRO: Foreign keys prevent orphaned data (sets without workouts, etc.)
- CON: Must explicitly enable (SQLite defaults are not web-app-friendly)

**Example:**
```typescript
// lib/db/index.ts
import Database from 'better-sqlite3'
import path from 'path'

const dbPath = path.join(process.cwd(), 'data', 'workout.db')
const db = new Database(dbPath)

// Configure SQLite for web application use
db.pragma('journal_mode = WAL')      // Write-Ahead Logging for concurrency
db.pragma('foreign_keys = ON')       // Enable foreign key constraints
db.pragma('busy_timeout = 5000')     // Wait 5s on locked database

export { db }
```

## Data Flow

### Request Flow: Logging a Set

```
User fills form (Client Component)
    ↓
useActionState calls Server Action
    ↓
Server Action validates input (Zod schema)
    ↓
Server Action checks authentication
    ↓
Server Action executes SQL INSERT (lib/queries/sets.ts)
    ↓
SQLite RETURNING clause returns inserted row
    ↓
Server Action detects PR (lib/utils/pr-detection.ts)
    ↓
Server Action returns { success, data, isPR }
    ↓
Client Component receives state update
    ↓
UI updates (pending → success, show PR celebration)
    ↓
Next.js revalidates cached workout page
```

### Request Flow: Viewing Workout History

```
User navigates to /workouts
    ↓
Next.js renders Server Component (app/(auth)/workouts/page.tsx)
    ↓
Server Component calls getRecentWorkouts() (lib/queries/workouts.ts)
    ↓
Query function executes SELECT against SQLite
    ↓
Results typed as Workout[] returned to component
    ↓
Server Component renders HTML with data
    ↓
Next.js streams HTML to client
    ↓
Client hydrates interactive portions (if any)
```

### State Management

For this application, **no global client state management needed**. Use:

- **Server Components** for reading data (fresh on every navigation)
- **Server Actions + useActionState** for mutations (built-in pending/error states)
- **URL state** for filters/search (searchParams, good for shareability)
- **React Context** (if needed) for minimal UI state (theme, language preference)

## Scaling Considerations

| Scale | Architecture Adjustments |
|-------|--------------------------|
| **0-1k users** | Monolith is ideal. SQLite with WAL mode handles 100s of concurrent readers. Single Next.js deployment on Vercel/Railway. |
| **1k-10k users** | Add caching layer (Redis) for frequently accessed data (exercise catalog, user PRs). Consider read replicas if read-heavy. SQLite still viable. |
| **10k+ users** | Migrate to PostgreSQL for better concurrent writes. Separate API layer from frontend. Add CDN for static assets. Consider edge functions for read paths. |

### Scaling Priorities

1. **First bottleneck: Database writes (concurrent logging)**
   - **Symptoms:** Slow form submissions, database locked errors
   - **Fix:** Optimize SQLite with WAL + higher busy_timeout. Consider batching writes. Eventually migrate to PostgreSQL.

2. **Second bottleneck: Cold starts (serverless)**
   - **Symptoms:** Slow initial page loads on Vercel
   - **Fix:** Keep database connection warm (connection pooling). Consider always-on server (Railway, Fly.io) instead of serverless.

3. **Third bottleneck: Client bundle size**
   - **Symptoms:** Slow page loads on mobile
   - **Fix:** Code-split chart libraries, lazy load heavy components, use Server Components aggressively.

## Anti-Patterns

### Anti-Pattern 1: Creating API Routes for Simple Mutations

**What people do:** Create `/api/sets/create` route, call with fetch from client.

**Why it's wrong:**
- Extra boilerplate (route handler + client fetch logic)
- Loses type safety between client and server
- Misses built-in benefits of Server Actions (progressive enhancement, useActionState)

**Do this instead:** Use Server Actions directly. They ARE the API layer for mutations in App Router.

### Anti-Pattern 2: Client-Side Data Fetching in Server Components

**What people do:** Use `useEffect` + `fetch` in page components.

**Why it's wrong:**
- Forces component to be Client Component (larger bundle, no RSC benefits)
- Loading states needed, waterfalls, poor UX
- Server Components can fetch data directly (no network round-trip)

**Do this instead:** Async Server Components with direct database queries.

### Anti-Pattern 3: Storing Denormalized Exercise Names

**What people do:** Store exercise name as string in `sets` table (e.g., "Bench Press").

**Why it's wrong:**
- Inconsistent naming fragments data ("Bench Press" vs "bench press" vs "BP")
- Impossible to calculate accurate PRs across naming variations
- Can't update exercise metadata retroactively

**Do this instead:** Use exercise_id foreign key, store canonical name + aliases in separate tables.

### Anti-Pattern 4: Not Enabling Foreign Keys in SQLite

**What people do:** Assume SQLite enforces foreign keys by default.

**Why it's wrong:**
- SQLite disables foreign keys by default
- Results in orphaned data (sets without workouts, workouts without users)
- Data integrity issues hard to debug later

**Do this instead:** `db.pragma('foreign_keys = ON')` at database initialization.

### Anti-Pattern 5: Mixing Server and Client Logic in Same File

**What people do:** Put database queries in files that also have `"use client"`.

**Why it's wrong:**
- Database imports bundled to client (security risk, huge bundle)
- Confusing boundaries (what runs where?)
- Breaks when deployed (client can't access filesystem)

**Do this instead:** Strict separation: `lib/queries/` (server), `lib/actions/` (server), `components/` (can be client).

## Integration Points

### External Services

| Service | Integration Pattern | Notes |
|---------|---------------------|-------|
| **Authentication** | NextAuth.js (Auth.js v5) | Server-side session checks in Server Actions/Components. Middleware for route protection. |
| **File Storage (future)** | Vercel Blob / S3 | For exercise images, form check videos. Store URLs in SQLite, not files. |
| **AI/LLM (future)** | OpenAI API via Server Actions | For form check analysis, workout suggestions. Keep AI integration in lib/ai/, return text metadata to SQLite. |
| **Charts** | Recharts (client-side) | Import in Client Components only. Pass data from Server Components as props. |

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| **Page ↔ Database** | Via lib/queries/ (reads) | Server Components call query functions directly. |
| **Form ↔ Database** | Via lib/actions/ (writes) | Client Components call Server Actions via useActionState. |
| **lib/queries ↔ Database** | Direct SQL execution | Use prepared statements. Return typed results. |
| **lib/actions ↔ lib/queries** | Function calls | Actions can call query functions for read-before-write patterns. |

## Build Order Recommendations

Based on dependencies, build in this order:

### Phase 1: Foundation
1. **Database schema** (`lib/db/schema.sql`) - Everything depends on this
2. **Database connection** (`lib/db/index.ts`) - Configuration and setup
3. **Type definitions** (`types/database.ts`) - Derived from schema
4. **Auth setup** (`lib/auth/`) - Needed for all protected features

### Phase 2: Exercise Catalog
5. **Exercise queries** (`lib/queries/exercises.ts`) - Read operations first
6. **Exercise seed data** (`lib/db/seed.ts`) - Populate initial catalog
7. **Exercise catalog page** (`app/(auth)/exercises/page.tsx`) - Browse and search

### Phase 3: Core Workout Logging
8. **Workout queries** (`lib/queries/workouts.ts`) - Session management
9. **Set queries** (`lib/queries/sets.ts`) - Set logging
10. **Workout actions** (`lib/actions/workouts.ts`) - Create/update sessions
11. **Set actions** (`lib/actions/sets.ts`) - Log sets
12. **Workout logging UI** (`app/(auth)/workouts/new/`) - Main feature

### Phase 4: History & PRs
13. **PR detection logic** (`lib/utils/pr-detection.ts`) - Calculate personal records
14. **Workout history page** (`app/(auth)/workouts/page.tsx`) - View past sessions
15. **Workout detail page** (`app/(auth)/workouts/[id]/page.tsx`) - Review individual sessions

### Phase 5: Analytics
16. **Stats queries** (`lib/queries/stats.ts`) - Aggregate data for charts
17. **Chart components** (`components/charts/`) - Visualization
18. **Stats dashboard** (`app/(auth)/stats/page.tsx`) - Progress tracking

### Phase 6: Polish
19. **Internationalization** (`lib/utils/i18n.ts`) - 繁體中文/English support
20. **Error boundaries** (`app/error.tsx`, route-specific `error.tsx`) - Graceful failures
21. **Loading states** (`app/loading.tsx`, route-specific `loading.tsx`) - UX polish

## Sources

**Next.js Architecture:**
- [Next.js Architecture in 2026 — Server-First, Client-Islands, and Scalable App Router Patterns](https://www.yogijs.tech/blog/nextjs-project-architecture-app-router)
- [Next.js: The Complete Guide for 2026](https://devtoolbox.dedyn.io/blog/nextjs-complete-guide)
- [Getting Started: Project Structure | Next.js](https://nextjs.org/docs/app/getting-started/project-structure)
- [⚡ Next.js (App Router) — Advanced Patterns for 2026](https://medium.com/@beenakumawat002/next-js-app-router-advanced-patterns-for-2026-server-actions-ppr-streaming-edge-first-b76b1b3dcac7)
- [The Ultimate Next.js App Router Architecture | Feature-Sliced Design](https://feature-sliced.design/blog/nextjs-app-router-guide)

**Next.js Colocation & Folder Structure:**
- [Next.js Colocation Template - Scalable Folder Structure Guide](https://next-colocation-template.vercel.app/)
- [Routing: Project Organization | Next.js](https://nextjs.org/docs/14/app/building-your-application/routing/colocation)
- [Understanding Route Visibility and Colocation in Next.js App Router](https://bridgetblog.hashnode.dev/understanding-route-visibility-and-colocation-in-nextjs-app-router)

**Server Actions & Validation:**
- [Next.js Server Actions Error Handling: A Production-Ready Guide](https://medium.com/@pawantripathi648/next-js-server-actions-error-handling-the-pattern-i-wish-i-knew-earlier-e717f28f2f75)
- [Next.js Server Actions: The Complete Guide (2026)](https://makerkit.dev/blog/tutorials/nextjs-server-actions)
- [Type safe Server Actions in your Next.js project | next-safe-action](https://next-safe-action.dev/)
- [Next.js Server Actions Security: 5 Vulnerabilities You Must Fix](https://makerkit.dev/blog/tutorials/secure-nextjs-server-actions)

**SQLite Configuration:**
- [Write-Ahead Logging](https://sqlite.org/wal.html)
- [Go 1.22, SQLite, and Next.js: The "Boring" Backend](https://mohammedeabdelaziz.github.io/articles/go-next-pt-2)
- [How SQLite Scales Read Concurrency](https://fly.io/blog/sqlite-internals-wal/)
- [How to Use SQLite in Node.js Applications](https://oneuptime.com/blog/post/2026-02-02-sqlite-nodejs/view)

**Workout App Data Modeling:**
- [How to Build a Database Schema for a Fitness Tracking Application?](https://www.back4app.com/tutorials/how-to-build-a-database-schema-for-a-fitness-tracking-application)
- [How to design a scalable data model for a personalized workout tracking app](https://www.dittofi.com/learn/how-to-design-a-data-model-for-a-workout-tracking-app)
- [A Data Model to Keep Track of Your Most Precious Possession | Vertabelo](https://vertabelo.com/blog/health-is-wealth-a-data-model-to-keep-track-of-your-most-precious-possession/)
- [Workout Tracking Guide 2024: Methods, Apps & How to Track Progress](https://setgraph.app/ai-blog/workout-tracking-guide-methods-apps-progress)

---
*Architecture research for: Workout/Fitness Tracking Application*
*Researched: 2026-02-13*
