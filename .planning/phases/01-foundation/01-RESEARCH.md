# Phase 1: Foundation - Research

**Researched:** 2026-02-13
**Domain:** Database schema, authentication, and i18n infrastructure for bilingual workout tracking
**Confidence:** HIGH

## Summary

Phase 1 establishes the foundational infrastructure for the workout tracking application. This phase is critical because schema decisions made here are expensive to change later—exercise normalization with canonical IDs and aliases must be correct from day one to prevent data fragmentation. Similarly, i18n architecture must be baked in from the start, not retrofitted.

The core technical stack is Next.js 16 App Router with Drizzle ORM and better-sqlite3 for local development, Better Auth for authentication with HTTP-only session cookies, and next-intl for bilingual support. SQLite must be configured with WAL mode immediately to prevent database locking issues under concurrent writes—a common pitfall that causes random 500 errors in production.

**Primary recommendation:** Build the database schema first with exercise canonical IDs, aliases table, and AI extension points (metadata fields). Configure SQLite with WAL mode and foreign keys enabled. Set up Better Auth with the nextCookies plugin for seamless Server Action integration. Implement next-intl middleware and translation files before writing any user-facing UI code.

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Next.js | 16.1.6+ | Full-stack React framework | App Router is the recommended approach for new projects, provides Server Components for data fetching and Server Actions for mutations |
| React | 19+ | UI library | Required by Next.js 16, stable Server Components |
| TypeScript | 5.x | Type safety | Essential for catching errors early, excellent autocomplete, Next.js has first-class support |
| Drizzle ORM | 0.45.1+ | Type-safe ORM | Lighter than Prisma for SQLite projects (7kb bundle), SQL-like API, excellent edge support |
| better-sqlite3 | Latest | SQLite driver | Most popular, synchronous API works well with Server Components, stable |
| Better Auth | Latest | Authentication | Top choice for 2026, native SQLite support, better TypeScript DX than Auth.js, built for App Router |
| next-intl | v4 | i18n for App Router | Designed for Server Components, hook-based API, supports 繁體中文/English switching |
| Zod | 4.2+ | Schema validation | TypeScript-first runtime validation, generates types automatically, zero dependencies |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| next-safe-action | Latest | Type-safe Server Actions | Wraps Server Actions with Zod validation, provides end-to-end type safety |
| drizzle-kit | Latest | Schema migrations | CLI for generating and running migrations, includes Drizzle Studio for DB visualization |
| server-only | Latest | Prevent client bundling | Ensures database code never bundles to client, build-time error if imported in Client Component |
| date-fns | Latest | Date utilities | Functional, tree-shakable, good for formatting workout dates |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Drizzle ORM | Prisma | Prisma has larger ecosystem but heavier bundle; Drizzle is lighter (7kb), more SQL-like, better for SQLite |
| Better Auth | Auth.js (NextAuth v5) | Auth.js is mature but feels like a toolkit to assemble; Better Auth is product-ready with cleaner SQLite adapter |
| better-sqlite3 | node:sqlite (Node 22.5+) | node:sqlite is built-in but less mature; better-sqlite3 is battle-tested, widely used |
| next-intl | next-i18next | next-i18next is Pages Router focused; next-intl is designed for App Router |

**Installation:**
```bash
# Core dependencies
npm install drizzle-orm better-sqlite3
npm install better-auth
npm install zod next-safe-action
npm install next-intl
npm install date-fns

# Dev dependencies
npm install -D drizzle-kit
npm install -D @better-auth/cli
npm install -D @types/better-sqlite3
npm install -D server-only
```

## Architecture Patterns

### Recommended Project Structure
```
workout-personal-record/
├── app/                           # Next.js App Router
│   ├── [locale]/                  # i18n locale routing
│   │   ├── (auth)/                # Auth-required routes
│   │   │   ├── layout.tsx         # Shared auth layout
│   │   │   └── ...                # Feature pages
│   │   ├── (public)/              # Public routes
│   │   │   ├── login/
│   │   │   └── signup/
│   │   ├── layout.tsx             # Root locale layout
│   │   └── page.tsx               # Landing page
│   ├── api/
│   │   └── auth/
│   │       └── [...all]/
│   │           └── route.ts       # Better Auth handler
│   └── layout.tsx                 # Root layout
│
├── lib/                           # Shared utilities
│   ├── db/
│   │   ├── index.ts               # Database connection with WAL mode
│   │   ├── schema.ts              # Drizzle schema definitions
│   │   └── seed.ts                # Exercise seed data
│   ├── auth/
│   │   ├── index.ts               # Better Auth configuration
│   │   └── session.ts             # Session helpers
│   ├── queries/                   # Data access layer (reads)
│   │   ├── exercises.ts
│   │   ├── workouts.ts
│   │   └── users.ts
│   ├── actions/                   # Server Actions (writes)
│   │   ├── workouts.ts
│   │   ├── sets.ts
│   │   └── auth.ts
│   ├── validations/               # Zod schemas
│   │   ├── workout.ts
│   │   └── set.ts
│   └── utils/
│       └── date.ts
│
├── messages/                      # i18n translation files
│   ├── en.json
│   └── zh-TW.json
│
├── data/                          # SQLite database (gitignored)
│   └── workout.db
│
├── drizzle/                       # Migrations
│   └── migrations/
│
├── i18n/
│   ├── routing.ts                 # next-intl routing config
│   └── request.ts                 # Request-scoped i18n config
│
└── middleware.ts                  # next-intl + auth middleware
```

### Pattern 1: Database Connection with WAL Mode

**What:** Configure SQLite with WAL mode and foreign keys enabled at initialization.

**When to use:** Before any database queries, during app startup.

**Example:**
```typescript
// lib/db/index.ts
import 'server-only'; // Prevents client bundling
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import path from 'path';

const dbPath = path.join(process.cwd(), 'data', 'workout.db');
const sqlite = new Database(dbPath);

// CRITICAL: Configure SQLite for web app concurrency
sqlite.pragma('journal_mode = WAL');      // Write-Ahead Logging
sqlite.pragma('foreign_keys = ON');       // Referential integrity
sqlite.pragma('busy_timeout = 5000');     // Wait 5s on lock

export const db = drizzle(sqlite);
```

**Source:** [How to Use SQLite in Node.js Applications](https://oneuptime.com/blog/post/2026-02-02-sqlite-nodejs/view), [better-sqlite3 docs](https://www.npmjs.com/package/better-sqlite3)

### Pattern 2: Exercise Schema with Canonical IDs and Aliases

**What:** Separate table for exercise aliases to support bilingual search while maintaining canonical exercise identity.

**When to use:** Core schema design, prevents exercise name fragmentation.

**Example:**
```typescript
// lib/db/schema.ts
import { sql } from 'drizzle-orm';
import { text, integer, sqliteTable } from 'drizzle-orm/sqlite-core';

export const exercises = sqliteTable('exercises', {
  id: text('id').primaryKey(), // UUID or slug
  canonicalName: text('canonical_name').notNull().unique(),
  muscleGroup: text('muscle_group').notNull(), // e.g., "chest", "legs"
  equipment: text('equipment'), // e.g., "barbell", "dumbbell"
  isCustom: integer('is_custom', { mode: 'boolean' }).default(false),
  userId: text('user_id'), // NULL for pre-loaded, set for custom
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const exerciseAliases = sqliteTable('exercise_aliases', {
  id: text('id').primaryKey(),
  exerciseId: text('exercise_id')
    .notNull()
    .references(() => exercises.id, { onDelete: 'cascade' }),
  alias: text('alias').notNull().unique(),
  language: text('language').notNull(), // 'en' or 'zh-TW'
  isPrimary: integer('is_primary', { mode: 'boolean' }).default(false),
});

export const workouts = sqliteTable('workouts', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(), // Better Auth user ID
  date: text('date').notNull(), // ISO date string
  notes: text('notes'),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const sets = sqliteTable('sets', {
  id: text('id').primaryKey(),
  workoutId: text('workout_id')
    .notNull()
    .references(() => workouts.id, { onDelete: 'cascade' }),
  exerciseId: text('exercise_id')
    .notNull()
    .references(() => exercises.id),
  weight: integer('weight').notNull(), // kg
  reps: integer('reps').notNull(),
  setNumber: integer('set_number').notNull(), // 1, 2, 3...
  // AI extension points (nullable for MVP)
  restSeconds: integer('rest_seconds'),
  perceivedEffort: integer('perceived_effort'), // 1-10 RPE
  notes: text('notes'),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`).notNull(),
});

// Type exports
export type Exercise = typeof exercises.$inferSelect;
export type InsertExercise = typeof exercises.$inferInsert;
export type ExerciseAlias = typeof exerciseAliases.$inferSelect;
export type Workout = typeof workouts.$inferSelect;
export type Set = typeof sets.$inferSelect;
```

**Source:** [Drizzle ORM schema definition](https://github.com/drizzle-team/drizzle-orm-docs/blob/main/src/content/docs/get-started-sqlite.mdx), prior research (ARCHITECTURE.md)

### Pattern 3: Better Auth Configuration for App Router

**What:** Set up Better Auth with SQLite adapter, email/password auth, and nextCookies plugin for seamless Server Action integration.

**When to use:** Authentication setup, before implementing protected routes.

**Example:**
```typescript
// lib/auth/index.ts
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/lib/db";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "sqlite",
  }),
  emailAndPassword: {
    enabled: true,
  },
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60, // 5 minutes
    },
  },
  plugins: [
    nextCookies(), // MUST be last plugin - auto-sets cookies in Server Actions
  ],
});

// API route handler
// app/api/auth/[...all]/route.ts
import { auth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";

export const { GET, POST } = toNextJsHandler(auth);
```

**Source:** [Better Auth with SQLite](https://www.better-auth.com/llms.txt/docs/integrations/nitro), [Better Auth Next.js integration](https://www.better-auth.com/llms.txt/docs/integrations/next)

### Pattern 4: Server Action with Auth Protection

**What:** Validate session in every Server Action before executing business logic.

**When to use:** All mutations that require authentication.

**Example:**
```typescript
// lib/actions/workouts.ts
"use server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { workouts } from "@/lib/db/schema";

const createWorkoutSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().optional(),
});

export async function createWorkout(formData: FormData) {
  // 1. Verify authentication
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  // 2. Validate input
  const parsed = createWorkoutSchema.safeParse({
    date: formData.get("date"),
    notes: formData.get("notes"),
  });

  if (!parsed.success) {
    return {
      success: false,
      errors: parsed.error.flatten().fieldErrors
    };
  }

  // 3. Execute mutation
  const [workout] = await db
    .insert(workouts)
    .values({
      id: crypto.randomUUID(),
      userId: session.user.id,
      date: parsed.data.date,
      notes: parsed.data.notes,
    })
    .returning();

  return { success: true, data: workout };
}
```

**Source:** [Better Auth Server Actions](https://www.better-auth.com/llms.txt/docs/integrations/next), prior research (ARCHITECTURE.md)

### Pattern 5: next-intl Configuration for Bilingual Support

**What:** Configure next-intl middleware and translation loading for zh-TW and en locales.

**When to use:** Initial i18n setup, before writing UI components.

**Example:**
```typescript
// i18n/routing.ts
import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['en', 'zh-TW'],
  defaultLocale: 'zh-TW',
});

// i18n/request.ts
import { getRequestConfig } from 'next-intl/server';
import { routing } from './routing';

export default getRequestConfig(async ({ requestLocale }) => {
  let locale = await requestLocale;

  if (!locale || !routing.locales.includes(locale as any)) {
    locale = routing.defaultLocale;
  }

  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
  };
});

// middleware.ts
import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

export default createMiddleware(routing);

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)']
};

// Usage in Server Component
// app/[locale]/page.tsx
import { getTranslations } from 'next-intl/server';

export default async function HomePage() {
  const t = await getTranslations('HomePage');
  return <h1>{t('title')}</h1>;
}
```

**Translation files:**
```json
// messages/en.json
{
  "HomePage": {
    "title": "Workout Tracker"
  },
  "Auth": {
    "signUp": "Sign Up",
    "logIn": "Log In",
    "email": "Email",
    "password": "Password"
  }
}

// messages/zh-TW.json
{
  "HomePage": {
    "title": "健身記錄"
  },
  "Auth": {
    "signUp": "註冊",
    "logIn": "登入",
    "email": "電子郵件",
    "password": "密碼"
  }
}
```

**Source:** [next-intl App Router setup](https://github.com/amannn/next-intl/blob/main/docs/src/pages/docs/getting-started/app-router.mdx), [next-intl middleware](https://github.com/amannn/next-intl/blob/main/docs/src/pages/docs/routing/middleware.mdx)

## Anti-Patterns to Avoid

### Anti-Pattern 1: Not Enabling WAL Mode

**What:** Using default SQLite journal mode instead of WAL.

**Why it's wrong:** Default mode blocks concurrent reads during writes, causing "database is locked" errors under concurrent Server Actions.

**Do this instead:** Enable WAL mode immediately: `sqlite.pragma('journal_mode = WAL')`

**Source:** [SQLite WAL documentation](https://sqlite.org/wal.html), [better-sqlite3 performance guide](https://github.com/WiseLibs/better-sqlite3/blob/master/docs/performance.md)

### Anti-Pattern 2: Exercise Names as Strings

**What:** Storing exercise name directly in sets table: `sets.exercise_name = "Bench Press"`

**Why it's wrong:** User logs "Bench Press" one day and "Barbell Bench" another → app treats as different exercises, PRs fragment.

**Do this instead:** Use `exerciseId` foreign key with canonical IDs and aliases table.

### Anti-Pattern 3: Inline Translation Strings

**What:** `{locale === 'en' ? 'Workout' : '訓練'}` scattered throughout components.

**Why it's wrong:** Unmaintainable as app grows, grammar differences break (pluralization), can't add third language easily.

**Do this instead:** Use `t('key')` with next-intl from day one.

### Anti-Pattern 4: No Server-Only Protection

**What:** Importing database code directly in components without `server-only` package.

**Why it's wrong:** Database code could accidentally bundle to client, exposing credentials and creating huge bundle.

**Do this instead:** Add `import 'server-only'` at top of `lib/db/index.ts`

**Source:** [Next.js server-only package](https://makerkit.dev/blog/tutorials/server-only-code-nextjs)

### Anti-Pattern 5: Skipping Foreign Key Constraints

**What:** Not enabling foreign keys: SQLite defaults to disabled.

**Why it's wrong:** Orphaned data (sets without workouts, workouts without users), data integrity issues.

**Do this instead:** `sqlite.pragma('foreign_keys = ON')` at initialization.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Session management | Custom JWT/cookie handling | Better Auth | Edge cases (refresh tokens, CSRF, secure cookies), session revocation, multi-device support |
| i18n routing | Manual locale detection | next-intl middleware | Handles locale negotiation, URL rewriting, cookie persistence, SEO |
| Schema migrations | Manual SQL scripts | drizzle-kit | Tracks applied migrations, generates diffs, rollback support, type safety |
| Input validation | Manual checks | Zod schemas | Type inference, runtime validation, error formatting, composition |
| UUID generation | Math.random() hacks | crypto.randomUUID() | Cryptographically secure, standard compliant, built-in to Node |

**Key insight:** Auth, i18n, and migrations have deceptive complexity. Initial implementation seems simple, but production edge cases (session refresh, locale negotiation, schema rollbacks) require battle-tested libraries.

## Common Pitfalls

### Pitfall 1: Database Locking Under Concurrent Writes

**What goes wrong:** Random "database is locked" errors when multiple Server Actions write simultaneously.

**Why it happens:** SQLite default mode doesn't handle concurrent writes well. Next.js may spawn multiple processes, each trying to write.

**How to avoid:**
- Enable WAL mode: `sqlite.pragma('journal_mode = WAL')`
- Use singleton connection pattern (one DB instance per process)
- Set busy timeout: `sqlite.pragma('busy_timeout = 5000')`

**Warning signs:**
- Errors in logs: `SqliteError: database is locked`
- Random 500 errors during form submissions
- Issues appear under load but not in development

**Source:** [SQLite WAL mode](https://sqlite.org/wal.html), prior research (PITFALLS.md Critical Pitfall #2)

### Pitfall 2: Exercise Name Fragmentation

**What goes wrong:** Same exercise logged with different names → progress tracking breaks, PRs don't calculate.

**Why it happens:** Treating exercise names as simple strings instead of normalized entities with aliases.

**How to avoid:**
- Design canonical exercise ID system in Phase 1
- Separate `exercises` and `exercise_aliases` tables
- Search across all aliases, save with canonical ID

**Warning signs:**
- Users report "lost my progress" when they change exercise spelling
- High number of unique exercises per user (>200 suggests fragmentation)
- Search doesn't find exercises user knows they logged

**Source:** Prior research (PITFALLS.md Critical Pitfall #1)

### Pitfall 3: i18n as Afterthought

**What goes wrong:** Implementing bilingual support after building UI creates rewrite-level work.

**Why it happens:** Starting English-only, adding Chinese later with inline conditionals.

**How to avoid:**
- Use next-intl from Phase 1
- All user-facing strings via translation keys: `t('key')`
- Never hardcode strings in JSX
- Test both languages during development

**Warning signs:**
- Seeing `{lang === 'en' ? ... : ...}` patterns in code
- Developer friction: "where do I add this string?"
- Pluralization bugs: "1 sets" in English

**Source:** Prior research (PITFALLS.md Critical Pitfall #4)

### Pitfall 4: No AI Extension Points in Schema

**What goes wrong:** Adding AI features later requires expensive migrations because schema lacks necessary context.

**Why it happens:** Building minimal schema without considering future AI needs.

**How to avoid:**
- Add metadata fields from Phase 1: `notes`, `perceived_effort`, `rest_seconds`
- Store timestamps: `created_at` on all tables
- Allow NULL for optional fields (don't force users to fill)
- Use TEXT columns for extensible JSON metadata if needed

**Warning signs:**
- Can't answer "how long did this workout take?" from schema
- No way to capture user's perceived difficulty
- Missing context for AI training

**Source:** Prior research (PITFALLS.md Critical Pitfall #5)

### Pitfall 5: Wrong Auth Pattern for App Router

**What goes wrong:** Using client-side auth patterns (localStorage tokens, client redirects) breaks Server Components security.

**Why it happens:** Following outdated tutorials, not understanding Server Components execution model.

**How to avoid:**
- Use Better Auth with HTTP-only cookies
- Validate session in every Server Action
- Use middleware for route protection
- Never store tokens in localStorage

**Warning signs:**
- Can call Server Action directly (curl) without auth
- Page flickers on load (SSR shows logged out, client shows logged in)
- JWT in localStorage instead of HTTP-only cookie

**Source:** Prior research (PITFALLS.md Critical Pitfall #6)

## Code Examples

### Database Initialization with Migrations

```typescript
// lib/db/index.ts
import 'server-only';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import path from 'path';
import * as schema from './schema';

const dbPath = path.join(process.cwd(), 'data', 'workout.db');
const sqlite = new Database(dbPath);

// Configure SQLite
sqlite.pragma('journal_mode = WAL');
sqlite.pragma('foreign_keys = ON');
sqlite.pragma('busy_timeout = 5000');

export const db = drizzle(sqlite, { schema });

// Run migrations on startup (dev only, use separate migration script for prod)
if (process.env.NODE_ENV === 'development') {
  migrate(db, { migrationsFolder: './drizzle/migrations' });
}
```

### Exercise Search with Bilingual Alias Support

```typescript
// lib/queries/exercises.ts
import 'server-only';
import { db } from '@/lib/db';
import { exercises, exerciseAliases } from '@/lib/db/schema';
import { eq, or, like, sql } from 'drizzle-orm';

export async function searchExercises(searchTerm: string, locale: string) {
  // Search across canonical name and aliases
  const results = await db
    .select({
      id: exercises.id,
      canonicalName: exercises.canonicalName,
      muscleGroup: exercises.muscleGroup,
      equipment: exercises.equipment,
      matchedAlias: exerciseAliases.alias,
    })
    .from(exercises)
    .leftJoin(
      exerciseAliases,
      eq(exerciseAliases.exerciseId, exercises.id)
    )
    .where(
      or(
        like(exercises.canonicalName, `%${searchTerm}%`),
        like(exerciseAliases.alias, `%${searchTerm}%`)
      )
    )
    .groupBy(exercises.id)
    .limit(20);

  return results;
}

export async function getExerciseDisplayName(
  exerciseId: string,
  locale: string
) {
  const [result] = await db
    .select({ alias: exerciseAliases.alias })
    .from(exerciseAliases)
    .where(
      and(
        eq(exerciseAliases.exerciseId, exerciseId),
        eq(exerciseAliases.language, locale),
        eq(exerciseAliases.isPrimary, true)
      )
    )
    .limit(1);

  return result?.alias || 'Unknown Exercise';
}
```

### Auth Middleware with Locale Support

```typescript
// middleware.ts
import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import createIntlMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

const intlMiddleware = createIntlMiddleware(routing);

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Run i18n middleware first
  const response = intlMiddleware(request);

  // Then check auth for protected routes
  const sessionCookie = getSessionCookie(request);

  // Extract locale from pathname
  const locale = pathname.split('/')[1];
  const isAuthRoute = ['/login', '/signup'].some(route =>
    pathname.includes(route)
  );
  const isProtectedRoute = pathname.includes('/workouts') ||
                          pathname.includes('/exercises');

  if (sessionCookie && isAuthRoute) {
    // Logged in user visiting auth pages → redirect to dashboard
    return NextResponse.redirect(
      new URL(`/${locale}/workouts`, request.url)
    );
  }

  if (!sessionCookie && isProtectedRoute) {
    // Not logged in visiting protected route → redirect to login
    return NextResponse.redirect(
      new URL(`/${locale}/login`, request.url)
    );
  }

  return response;
}

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)']
};
```

## Configuration Checklist

### TypeScript Configuration

```json
// tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "target": "ES2022",
    "lib": ["ES2022"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "preserve",
    "incremental": true,
    "paths": {
      "@/*": ["./*"]
    }
  }
}
```

### Drizzle Kit Configuration

```typescript
// drizzle.config.ts
import type { Config } from 'drizzle-kit';

export default {
  schema: './lib/db/schema.ts',
  out: './drizzle/migrations',
  dialect: 'sqlite',
  dbCredentials: {
    url: './data/workout.db',
  },
  verbose: true,
  strict: true,
} satisfies Config;
```

### Next.js Configuration

```typescript
// next.config.ts
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

const nextConfig: NextConfig = {
  // Ensure server-only packages don't bundle to client
  serverExternalPackages: ['better-sqlite3'],
};

export default withNextIntl(nextConfig);
```

### Environment Variables

```bash
# .env.local (development)
DATABASE_URL="file:./data/workout.db"
BETTER_AUTH_SECRET="generate-with-openssl-rand-base64-32"
BETTER_AUTH_URL="http://localhost:3000"
NODE_ENV="development"

# .env.production (for production)
DATABASE_URL="libsql://[your-turso-db].turso.io"
TURSO_AUTH_TOKEN="your-token"
BETTER_AUTH_SECRET="production-secret-32-chars-min"
BETTER_AUTH_URL="https://your-app.vercel.app"
```

## Phase 1 Success Criteria Validation

| Criterion | How to Verify |
|-----------|---------------|
| User can sign up with email and password | Test signup form, check user created in database |
| User can log in and stay logged in across browser refresh | Login, refresh page, verify still authenticated (session cookie persists) |
| App supports language toggle between 繁體中文 and English | Toggle locale, verify UI strings update, check translations comprehensive |
| Database schema exists with canonical exercise IDs, aliases table, and workout tables | Run migrations, verify tables created, inspect schema with Drizzle Studio |
| SQLite is configured with WAL mode and foreign keys enabled | Check `PRAGMA journal_mode` returns 'wal', `PRAGMA foreign_keys` returns '1' |

## Open Questions

1. **Exercise Seed Data Size**
   - What we know: Need ~50 common exercises with bilingual aliases for MVP
   - What's unclear: Exact exercises to include, priority order, muscle group taxonomy
   - Recommendation: Research top 50 exercises from competitor apps (Strong, JEFIT), validate with exercise science sources (NSCA, ACSM)

2. **Turso Migration Timing**
   - What we know: Local SQLite works for development, Turso needed for Vercel production
   - What's unclear: When to migrate (Phase 1 or Phase 4+)
   - Recommendation: Use better-sqlite3 for Phase 1-3 (local dev), plan Turso migration for Phase 4 when deploying to production

3. **Session Duration**
   - What we know: Better Auth supports configurable session length
   - What's unclear: Optimal session duration for gym app (hours? days? weeks?)
   - Recommendation: Start with 30-day session, monitor analytics for re-auth friction

## Sources

### Primary (HIGH confidence)

- [Better Auth Documentation](https://www.better-auth.com/llms.txt/docs) - SQLite adapter, Next.js integration, Server Actions
- [next-intl Documentation](https://github.com/amannn/next-intl) - App Router setup, middleware configuration
- [Drizzle ORM Documentation](https://github.com/drizzle-team/drizzle-orm-docs) - SQLite schema, migrations, type safety
- [SQLite WAL Documentation](https://sqlite.org/wal.html) - Write-Ahead Logging for concurrency
- [better-sqlite3 Documentation](https://www.npmjs.com/package/better-sqlite3) - Node.js SQLite driver
- [Next.js 16 Documentation](https://nextjs.org/docs) - App Router, Server Components, Server Actions

### Secondary (MEDIUM confidence)

- [How to Use SQLite in Node.js Applications](https://oneuptime.com/blog/post/2026-02-02-sqlite-nodejs/view) - WAL mode configuration, 2026
- [Server-only Code in Next.js](https://makerkit.dev/blog/tutorials/server-only-code-nextjs) - Preventing client bundling
- [How to Build a Database Schema for Fitness Tracking](https://www.back4app.com/tutorials/how-to-build-a-database-schema-for-a-fitness-tracking-application) - Domain patterns
- Prior project research: STACK.md, ARCHITECTURE.md, PITFALLS.md (2026-02-13)

### Tertiary (LOW confidence)

- Various fitness app UX research - Validated patterns for exercise naming
- GitHub discussions on SQLite locking - Community solutions

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - All core technologies verified with official 2026 documentation
- Architecture: HIGH - Patterns verified with official Next.js, Drizzle, Better Auth docs
- Pitfalls: HIGH - Critical pitfalls validated across technical docs and prior domain research

**Research date:** 2026-02-13
**Valid until:** ~60 days (stable technologies, conservative estimate)

---

*Research complete. Ready for planning.*
