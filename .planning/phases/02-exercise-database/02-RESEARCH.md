# Phase 2: Exercise Database - Research

**Researched:** 2026-02-13
**Domain:** Exercise catalog browsing and bilingual search with SQLite + Drizzle ORM
**Confidence:** HIGH

## Summary

Phase 2 implements a browsable, searchable exercise catalog with bilingual support (English + 繁體中文). The architecture leverages the existing schema's canonical exercise IDs and aliases table to prevent fragmentation while supporting localized display names. Research confirms that Drizzle ORM's seeding capabilities, SQLite's native LIKE operator, and Next.js 16's Server Components pattern provide a robust foundation for this phase.

Key architectural decisions include: (1) using drizzle-seed for deterministic data seeding, (2) implementing case-insensitive partial matching with SQLite's LIKE operator on the aliases table, (3) fetching exercises in Server Components with URL-based search params for SSR/bookmarkability, and (4) using discriminated unions for type-safe filter handling.

**Primary recommendation:** Use drizzle-seed to populate ~50 exercises with bilingual aliases, implement search as a Server Component with URL search params, and use SQLite's LIKE operator with COLLATE NOCASE for case-insensitive partial matching across both languages.

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| drizzle-seed | latest | Seed exercise data | Official Drizzle ecosystem tool for deterministic seeding |
| SQLite LIKE | native | Partial text search | Built into SQLite, no dependencies, case-insensitive by default for ASCII |
| Next.js Server Components | 16.1.5 | Data fetching | Standard pattern for SSR data fetching in Next.js 16 |
| URL Search Params | native | Search state | Provides bookmarkable URLs, SSR-compatible, no client state sync |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| use-debounce | latest | Debounce search input | Client-side search input to reduce server requests (optional optimization) |
| nuqs | latest | Type-safe search params | Alternative to manual useSearchParams for complex filters (optional) |
| Zod | 4.3.6 (installed) | Search param validation | Already in project, use for validating search/filter inputs |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| drizzle-seed | Manual SQL INSERT | drizzle-seed provides type safety and deterministic data generation |
| LIKE operator | FTS5 (Full-Text Search) | FTS5 adds complexity and disk overhead; LIKE is sufficient for ~50 exercises |
| Server Components | Client-side filtering | Server Components enable SSR, better initial load, no hydration mismatch |

**Installation:**
```bash
npm install drizzle-seed use-debounce
```

## Architecture Patterns

### Recommended Project Structure
```
lib/
├── db/
│   ├── schema.ts           # Already exists with exercises + aliases tables
│   ├── index.ts            # Already exists with db connection
│   └── seed.ts             # NEW: Seed script for exercises + aliases
├── queries/
│   └── exercises.ts        # NEW: Server-only exercise queries
app/
├── [locale]/
│   └── (auth)/
│       └── exercises/
│           └── page.tsx    # NEW: Server Component for exercise browsing
├── components/
│   └── exercise-search.tsx # NEW: Client Component for search input
```

### Pattern 1: Bilingual Data Seeding with Aliases

**What:** Seed canonical exercises with multiple aliases per language (one primary, optionally multiple secondary aliases)

**When to use:** Populating the exercises and exerciseAliases tables for Phase 2

**Example:**
```typescript
// Source: Context7 - Drizzle Seed (https://orm.drizzle.team/docs/seed-overview)
// lib/db/seed.ts
import { db } from './index';
import { exercises, exerciseAliases } from './schema';
import { nanoid } from 'nanoid'; // or any ID generator

const exerciseData = [
  {
    canonical: 'barbell-bench-press',
    muscleGroup: 'chest',
    equipment: 'barbell',
    aliases: [
      { lang: 'en', text: 'Barbell Bench Press', primary: true },
      { lang: 'en', text: 'Flat Barbell Bench', primary: false },
      { lang: 'zh-TW', text: '槓鈴臥推', primary: true },
    ]
  },
  {
    canonical: 'squat',
    muscleGroup: 'legs',
    equipment: 'barbell',
    aliases: [
      { lang: 'en', text: 'Barbell Squat', primary: true },
      { lang: 'en', text: 'Back Squat', primary: false },
      { lang: 'zh-TW', text: '槓鈴深蹲', primary: true },
    ]
  },
  // ... ~48 more exercises
];

async function seed() {
  for (const ex of exerciseData) {
    const exerciseId = nanoid();

    // Insert exercise
    await db.insert(exercises).values({
      id: exerciseId,
      canonicalName: ex.canonical,
      muscleGroup: ex.muscleGroup,
      equipment: ex.equipment,
      isCustom: false,
      userId: null,
    });

    // Insert aliases
    for (const alias of ex.aliases) {
      await db.insert(exerciseAliases).values({
        id: nanoid(),
        exerciseId,
        alias: alias.text,
        language: alias.lang,
        isPrimary: alias.primary,
      });
    }
  }
}

seed().then(() => console.log('Seeding complete'));
```

### Pattern 2: Bilingual Search with LIKE Operator

**What:** Case-insensitive partial matching across exercise aliases in both languages

**When to use:** Implementing the search feature in Phase 2

**Example:**
```typescript
// Source: Context7 - Drizzle ORM (https://github.com/drizzle-team/drizzle-orm-docs)
// lib/queries/exercises.ts
import 'server-only';
import { db } from '@/lib/db';
import { exercises, exerciseAliases } from '@/lib/db/schema';
import { sql, eq } from 'drizzle-orm';

export async function searchExercises(query: string, locale: string) {
  if (!query) {
    // Return all exercises with primary alias in user's locale
    return db
      .select({
        id: exercises.id,
        canonicalName: exercises.canonicalName,
        muscleGroup: exercises.muscleGroup,
        equipment: exercises.equipment,
        displayName: exerciseAliases.alias,
      })
      .from(exercises)
      .innerJoin(
        exerciseAliases,
        sql`${exerciseAliases.exerciseId} = ${exercises.id} AND ${exerciseAliases.language} = ${locale} AND ${exerciseAliases.isPrimary} = 1`
      )
      .where(eq(exercises.isCustom, false));
  }

  // Search across ALL aliases (both languages) for partial matches
  // SQLite LIKE is case-insensitive by default for ASCII characters
  const searchPattern = `%${query}%`;

  return db
    .select({
      id: exercises.id,
      canonicalName: exercises.canonicalName,
      muscleGroup: exercises.muscleGroup,
      equipment: exercises.equipment,
      displayName: exerciseAliases.alias,
      matchedAlias: sql<string>`${exerciseAliases.alias}`, // The alias that matched
    })
    .from(exercises)
    .innerJoin(
      exerciseAliases,
      eq(exerciseAliases.exerciseId, exercises.id)
    )
    .where(
      sql`${exerciseAliases.alias} LIKE ${searchPattern} COLLATE NOCASE`
    )
    .groupBy(exercises.id) // Deduplicate if multiple aliases match
    .limit(50);
}
```

### Pattern 3: Server Component with URL Search Params

**What:** Fetch exercise data in Server Component using URL search params for search query

**When to use:** Building the exercises page in Phase 2

**Example:**
```typescript
// Source: Context7 - Next.js 16 (https://github.com/vercel/next.js/blob/v16.1.5)
// app/[locale]/(auth)/exercises/page.tsx
import { searchExercises } from '@/lib/queries/exercises';
import { getTranslations } from 'next-intl/server';

export default async function ExercisesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { locale } = await params;
  const { q: query } = await searchParams;

  const exercises = await searchExercises(query || '', locale);
  const t = await getTranslations({ locale, namespace: 'Exercises' });

  return (
    <div>
      <h1>{t('title')}</h1>
      <ExerciseSearch initialQuery={query} />
      <ExerciseList exercises={exercises} />
    </div>
  );
}
```

### Pattern 4: Debounced Client-Side Search Input

**What:** Client Component that updates URL search params with debouncing

**When to use:** Search input component that triggers server re-render

**Example:**
```typescript
// Source: WebSearch - Next.js debounce patterns (https://nextjs.org/learn/dashboard-app/adding-search-and-pagination)
// components/exercise-search.tsx
'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useDebouncedCallback } from 'use-debounce';

export function ExerciseSearch({ initialQuery }: { initialQuery?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleSearch = useDebouncedCallback((term: string) => {
    const params = new URLSearchParams(searchParams);
    if (term) {
      params.set('q', term);
    } else {
      params.delete('q');
    }
    router.replace(`?${params.toString()}`);
  }, 300);

  return (
    <input
      type="search"
      placeholder="Search exercises..."
      defaultValue={initialQuery}
      onChange={(e) => handleSearch(e.target.value)}
    />
  );
}
```

### Anti-Patterns to Avoid

- **Don't fetch all exercises client-side and filter in browser:** Defeats SSR benefits, hurts SEO, causes hydration issues, and doesn't scale
- **Don't store search state in useState:** Makes URLs un-bookmarkable, breaks browser back button, prevents SSR
- **Don't use FTS5 for small datasets:** Adds complexity, requires separate index tables, overkill for ~50 exercises
- **Don't hardcode translations in components:** Use next-intl messages for UI strings, database aliases for exercise names
- **Don't create duplicate exercises for different languages:** Use canonical IDs + aliases pattern already in schema

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Data seeding | Manual INSERT scripts | drizzle-seed | Type-safe, deterministic, integrates with schema, generates realistic data |
| URL state sync | Custom useEffect sync logic | URL search params directly | Built-in Next.js pattern, SSR-compatible, no race conditions |
| Search debouncing | Custom setTimeout/clearTimeout | use-debounce library | Handles cleanup, memory leaks, edge cases automatically |
| Type-safe search params | Manual parsing/validation | nuqs or Zod schemas | Prevents typos, validates on both client and server |

**Key insight:** SQLite + Drizzle provides robust querying primitives (LIKE, COLLATE NOCASE) that handle common search patterns without external libraries. The schema's canonical ID + aliases design prevents data fragmentation while enabling natural bilingual support.

## Common Pitfalls

### Pitfall 1: Case Sensitivity with Non-ASCII Characters

**What goes wrong:** SQLite's LIKE operator is case-insensitive by default, but only for ASCII characters (a-z). Chinese characters and accented characters are case-sensitive in LIKE without COLLATE NOCASE.

**Why it happens:** SQLite's default collation doesn't include full Unicode case folding.

**How to avoid:** Always use `COLLATE NOCASE` in WHERE clauses when searching text columns that may contain non-ASCII characters. For example: `WHERE alias LIKE '%search%' COLLATE NOCASE`

**Warning signs:** Users report that searching "深蹲" (squat in Chinese) works, but searching "BENCH" doesn't match "bench" in exercise names.

**Source:** [SQLite Case-Insensitive Comparisons](https://www.designcise.com/web/tutorial/how-to-do-case-insensitive-comparisons-in-sqlite) (MEDIUM confidence - WebSearch verified with official docs)

### Pitfall 2: Forgetting to Deduplicate Multi-Alias Matches

**What goes wrong:** When an exercise has multiple aliases (e.g., "Bench Press" and "Flat Bench"), a search for "bench" returns duplicate rows for the same exercise.

**Why it happens:** JOIN on exerciseAliases returns one row per matching alias.

**How to avoid:** Use `GROUP BY exercises.id` to deduplicate results, or use DISTINCT, or filter to only primary aliases if duplicates are undesirable.

**Warning signs:** Exercise list shows "Barbell Bench Press" twice when searching "bench".

### Pitfall 3: Not Seeding Database Before Running App

**What goes wrong:** Users navigate to /exercises page and see "No exercises found" even though schema exists.

**Why it happens:** Migration creates tables, but doesn't populate them with seed data.

**How to avoid:** Add a `db:seed` script to package.json and document it in README. Run seed script after migrations in development setup.

**Warning signs:** Database tables exist (no errors), but SELECT returns empty arrays.

### Pitfall 4: Hardcoding Locale in Server Queries

**What goes wrong:** Exercise names always display in one language (e.g., English) regardless of user's locale setting.

**Why it happens:** Query doesn't use the locale parameter to filter exerciseAliases by language.

**How to avoid:** Always pass locale from `params` to query functions and filter aliases by `language = locale`.

**Warning signs:** User switches language toggle, but exercise names don't change.

### Pitfall 5: Using Client Components for Data Fetching

**What goes wrong:** Initial page load is slow, SEO suffers, and you see React hydration warnings.

**Why it happens:** Fetching in Client Components requires an API route or Server Action, adding a network round-trip after hydration.

**How to avoid:** Fetch data in Server Components using async/await. Only use Client Components for interactive UI (search input, filters).

**Warning signs:** Network tab shows API requests after page load, "Warning: Text content did not match" in console.

## Code Examples

Verified patterns from official sources:

### Seed Script Structure

```typescript
// Source: Context7 - Drizzle Seed (https://orm.drizzle.team/docs/seed-overview)
// lib/db/seed.ts
import { db } from './index';
import { exercises, exerciseAliases } from './schema';

async function main() {
  console.log('Seeding database...');

  // Example: Insert exercises and aliases
  const exerciseId = 'ex_barbell_bench_press';

  await db.insert(exercises).values({
    id: exerciseId,
    canonicalName: 'barbell-bench-press',
    muscleGroup: 'chest',
    equipment: 'barbell',
    isCustom: false,
    userId: null,
  });

  await db.insert(exerciseAliases).values([
    {
      id: 'alias_1',
      exerciseId,
      alias: 'Barbell Bench Press',
      language: 'en',
      isPrimary: true,
    },
    {
      id: 'alias_2',
      exerciseId,
      alias: '槓鈴臥推',
      language: 'zh-TW',
      isPrimary: true,
    },
  ]);

  console.log('Seeding complete');
}

main().catch(console.error);
```

### Case-Insensitive Search Query

```typescript
// Source: Context7 - Drizzle ORM (https://github.com/drizzle-team/drizzle-orm-docs)
import { db } from '@/lib/db';
import { exercises, exerciseAliases } from '@/lib/db/schema';
import { sql, eq } from 'drizzle-orm';

const searchPattern = `%${query}%`;

const results = await db
  .select()
  .from(exerciseAliases)
  .where(
    sql`${exerciseAliases.alias} LIKE ${searchPattern} COLLATE NOCASE`
  );
```

### Server Component Data Fetching

```typescript
// Source: Context7 - Next.js 16 (https://github.com/vercel/next.js/blob/v16.1.5)
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { locale } = await params;
  const { q } = await searchParams;

  const data = await searchExercises(q || '', locale);

  return <div>{/* Render data */}</div>;
}
```

### Client Search Input with Debouncing

```typescript
// Source: WebSearch - Next.js patterns (https://nextjs.org/learn/dashboard-app/adding-search-and-pagination)
'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useDebouncedCallback } from 'use-debounce';

export function SearchInput() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleSearch = useDebouncedCallback((term: string) => {
    const params = new URLSearchParams(searchParams);
    term ? params.set('q', term) : params.delete('q');
    router.replace(`?${params.toString()}`);
  }, 300);

  return (
    <input
      type="search"
      onChange={(e) => handleSearch(e.target.value)}
      defaultValue={searchParams.get('q') || ''}
    />
  );
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Client-side filtering | Server Components + URL params | Next.js 13 (2022) | Better SEO, faster initial load, bookmarkable state |
| useEffect for URL sync | Direct router.replace | Next.js App Router | No race conditions, simpler mental model |
| Custom debounce hooks | use-debounce library | 2024-2025 | Better cleanup, edge case handling |
| React Query for local data | Server Components | React 18-19 (2023-2024) | Fewer dependencies, simpler data flow |

**Deprecated/outdated:**
- **Pages Router patterns:** getServerSideProps is legacy; use async Server Components in App Router
- **Client-side i18n loading:** Load translations server-side with next-intl's `getTranslations` for better performance

## Open Questions

1. **Exercise taxonomy completeness**
   - What we know: Schema supports muscleGroup (text) and equipment (text) fields
   - What's unclear: Should we use enums/unions for muscle groups (chest, back, legs, etc.) or keep as free text?
   - Recommendation: Start with free text for flexibility during Phase 2; refactor to enums in Phase 3 if filtering by muscle group is added

2. **Alias uniqueness constraints**
   - What we know: Current schema has unique index on (exerciseId, language, isPrimary)
   - What's unclear: Should we prevent duplicate aliases across different exercises (e.g., two exercises both called "Squat")?
   - Recommendation: Allow duplicates for Phase 2; add disambiguation UI if user feedback indicates confusion

3. **Search result ranking**
   - What we know: LIKE operator provides basic matching
   - What's unclear: Should primary aliases rank higher than secondary aliases in search results?
   - Recommendation: Return all matches for Phase 2; add ranking logic (ORDER BY isPrimary DESC) if user testing shows relevance issues

4. **Exercise count target**
   - What we know: Requirements specify ~50 exercises
   - What's unclear: Should we seed exactly 50, or is this a minimum/approximate target?
   - Recommendation: Seed 50-60 common exercises covering major muscle groups and equipment types

## Sources

### Primary (HIGH confidence)
- [Drizzle Seed Documentation](https://orm.drizzle.team/docs/seed-overview) - Seeding patterns, API, examples
- [Drizzle ORM Documentation](https://github.com/drizzle-team/drizzle-orm-docs) - Query patterns, LIKE operator
- [Next.js 16 Documentation](https://github.com/vercel/next.js/blob/v16.1.5) - Server Components, search params, data fetching
- [SQLite LIKE Documentation](https://www.sqlite.org/lang_expr.html) - LIKE operator behavior, case sensitivity

### Secondary (MEDIUM confidence)
- [Next.js Learn Dashboard App](https://nextjs.org/learn/dashboard-app/adding-search-and-pagination) - Search and pagination patterns
- [SQLite Tutorial - LIKE operator](https://www.sqlitetutorial.net/sqlite-like/) - Pattern matching examples
- [ShallowDepth - SQLite Case-Insensitive Search](https://shallowdepth.online/posts/2022/01/5-ways-to-implement-case-insensitive-search-in-sqlite-with-full-unicode-support/) - Unicode case sensitivity
- [Medium - Database I18N patterns](https://medium.com/walkin/database-internationalization-i18n-localization-l10n-design-patterns-94ff372375c6) - Bilingual database design
- [Phrase Blog - Multilingual Database Structure](https://phrase.com/blog/posts/best-database-structure-for-keeping-multilingual-data/) - Translation table patterns
- [StrengthLog Exercise Directory](https://www.strengthlog.com/exercise-directory/) - Exercise taxonomy reference
- [Wikipedia - Weight Training Exercises](https://en.wikipedia.org/wiki/List_of_weight_training_exercises) - Comprehensive exercise list
- [Makerkit - Next.js Server Actions Guide](https://makerkit.dev/blog/tutorials/nextjs-server-actions) - Server Actions best practices
- [React 19 useOptimistic Hook](https://react.dev/reference/react/useOptimistic) - Optimistic UI patterns

### Tertiary (LOW confidence)
- Various Medium articles on debouncing in Next.js - Patterns are consistent but not official sources
- Community forum discussions on drizzle-seed usage - Helpful but not authoritative

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - Context7 verified for Drizzle, Next.js; SQLite LIKE is well-documented
- Architecture: HIGH - Official Next.js 16 and Drizzle docs provide clear patterns
- Pitfalls: MEDIUM - Based on common patterns and community experience, some verified with official docs

**Research date:** 2026-02-13
**Valid until:** 2026-03-15 (30 days - stable stack, no breaking changes expected)
