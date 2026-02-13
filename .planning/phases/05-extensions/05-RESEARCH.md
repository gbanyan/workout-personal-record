# Phase 5: Extensions - Research

**Researched:** 2026-02-13
**Domain:** Form handling, data validation, CSV export, and database constraints
**Confidence:** HIGH

## Summary

Phase 5 extends the workout tracker with custom exercise creation and data export capabilities. The research reveals that the existing stack (Zod, Server Actions, Drizzle ORM) already provides all necessary tools without requiring new dependencies. Custom exercises require user-scoped unique constraints to prevent duplicates while allowing different users to have the same exercise names. CSV export can be implemented entirely client-side using PapaParse with blob downloads, avoiding server memory issues.

The critical insight is that custom exercises must work identically to pre-loaded exercises (same logging, PRs, charts) because they share the same database schema. This means most implementation work is in the creation UI and ensuring proper user scoping, not in modifying existing features.

**Primary recommendation:** Use Drizzle composite unique constraints for user-scoped exercise names, implement Server Actions with Zod validation for form handling (following existing patterns), and use client-side CSV generation with PapaParse to avoid server memory limits.

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Zod | ^4.3.6 | Schema validation for custom exercise forms | Already in stack; TypeScript-first validation library, industry standard for Server Actions validation |
| Drizzle ORM | ^0.45.1 | Database schema with composite unique constraints | Already in stack; handles user-scoped data constraints natively |
| Server Actions | Next.js 16 | Form mutations with useActionState | Already in stack; built-in Next.js pattern for type-safe mutations |
| PapaParse | Latest | CSV generation and export | Fastest browser CSV parser, RFC 4180 compliant, 89.6 benchmark score |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| next-safe-action | ^8.0.11 | Type-safe Server Actions wrapper | Already in stack; optional upgrade from manual validation (provides middleware pattern for auth/validation) |
| nanoid | Current | ID generation for custom exercises | Already in stack; same pattern as existing exercise IDs |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| PapaParse | Server-side CSV generation | Client-side avoids server memory issues for large exports, faster for users |
| Manual validation | next-safe-action everywhere | Project already uses manual Zod + Server Actions pattern; consistent codebase vs. migration effort |
| Composite unique | Application-level duplicate checking | Database constraints guarantee uniqueness even under concurrent writes |

**Installation:**
```bash
npm install papaparse
npm install --save-dev @types/papaparse
```

## Architecture Patterns

### Recommended Project Structure
```
lib/
├── actions/
│   ├── workouts.ts      # Existing workout mutations
│   └── exercises.ts     # NEW: Custom exercise creation
├── queries/
│   ├── exercises.ts     # UPDATE: Include custom exercises in search
│   └── workouts.ts      # No changes (works with custom exercises automatically)
app/[locale]/(auth)/
├── exercises/
│   └── new/
│       └── page.tsx     # NEW: Custom exercise creation form
└── export/
    └── page.tsx         # NEW: CSV export UI
```

### Pattern 1: User-Scoped Unique Constraints

**What:** Prevent duplicate custom exercise names per user while allowing different users to have the same names

**When to use:** Any user-owned data that needs uniqueness within a user's scope but not globally

**Example:**
```typescript
// Source: https://orm.drizzle.team/docs/indexes-constraints
import { sqliteTable, text, integer, unique } from "drizzle-orm/sqlite-core";

export const exercises = sqliteTable("exercises", {
  id: text("id").primaryKey(),
  canonicalName: text("canonical_name").notNull(),
  muscleGroup: text("muscle_group").notNull(),
  equipment: text("equipment"),
  isCustom: integer("is_custom", { mode: "boolean" }).notNull().default(false),
  userId: text("user_id"), // NULL for pre-loaded, user ID for custom
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (t) => ({
  // Composite unique: (userId, canonicalName) must be unique
  // Allows: User A has "Custom Squat", User B has "Custom Squat"
  // Prevents: User A creates "Custom Squat" twice
  userExerciseUnique: unique().on(t.userId, t.canonicalName),
}));
```

### Pattern 2: Server Actions with useActionState Error Handling

**What:** Return errors as data (not thrown exceptions), display via useActionState hook

**When to use:** All form submissions in Next.js 15+

**Example:**
```typescript
// Source: https://nextjs.org/docs/app/guides/forms
"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";

const createExerciseSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  muscleGroup: z.enum(["chest", "back", "shoulders", "arms", "legs", "core"]),
  equipment: z.enum(["barbell", "dumbbell", "cable", "machine", "bodyweight"]).optional(),
});

export async function createCustomExercise(prevState: any, formData: FormData) {
  // 1. Authenticate
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return { message: "Unauthorized" };
  }

  // 2. Validate
  const result = createExerciseSchema.safeParse({
    name: formData.get("name"),
    muscleGroup: formData.get("muscleGroup"),
    equipment: formData.get("equipment"),
  });

  if (!result.success) {
    return {
      errors: result.error.flatten().fieldErrors,
      message: "Validation failed",
    };
  }

  // 3. Mutate (handle unique constraint violation)
  try {
    const exerciseId = `ex_custom_${nanoid()}`;
    await db.insert(exercises).values({
      id: exerciseId,
      canonicalName: slugify(result.data.name),
      isCustom: true,
      userId: session.user.id,
      // ... other fields
    });

    revalidatePath("/exercises");
    return { success: true, exerciseId };
  } catch (error) {
    // SQLite unique constraint violation code
    if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return { message: "You already have an exercise with this name" };
    }
    return { message: "Failed to create exercise" };
  }
}
```

**Client component:**
```typescript
// Source: https://medium.com/@sorayacantos/handling-forms-in-next-js-with-next-form-server-actions-useactionstate-and-zod-validation-15f9932b0a9e
"use client";

import { useActionState } from "react";

export function CustomExerciseForm() {
  const [state, formAction, isPending] = useActionState(createCustomExercise, null);

  return (
    <form action={formAction}>
      <input name="name" />
      {state?.errors?.name && <p className="error">{state.errors.name[0]}</p>}

      <select name="muscleGroup">
        {/* options */}
      </select>
      {state?.errors?.muscleGroup && <p className="error">{state.errors.muscleGroup[0]}</p>}

      {state?.message && <p className="error">{state.message}</p>}

      <button disabled={isPending}>
        {isPending ? "Creating..." : "Create Exercise"}
      </button>
    </form>
  );
}
```

### Pattern 3: Client-Side CSV Export with Blob Download

**What:** Generate CSV in browser from fetched data, trigger download without server round-trip

**When to use:** Data exports where all data can fit in browser memory (reasonable for personal workout history)

**Example:**
```typescript
// Source: https://context7.com/mholt/papaparse/llms.txt
"use client";

import Papa from "papaparse";

export function ExportButton({ userId }: { userId: string }) {
  const [isExporting, setIsExporting] = useState(false);

  async function handleExport() {
    setIsExporting(true);

    // 1. Fetch data from Server Action or API route
    const workoutData = await getWorkoutHistoryForExport(userId);

    // 2. Flatten nested structure for CSV
    const flatData = workoutData.flatMap(workout =>
      workout.exercises.flatMap(exercise =>
        exercise.sets.map(set => ({
          date: workout.date,
          exerciseName: exercise.displayName,
          muscleGroup: exercise.muscleGroup,
          equipment: exercise.equipment,
          setNumber: set.setNumber,
          weight: set.weight,
          reps: set.reps,
          isPR: set.isPR ? "Yes" : "No",
        }))
      )
    );

    // 3. Generate CSV
    const csv = Papa.unparse(flatData, {
      quotes: false,
      delimiter: ",",
      header: true,
      newline: "\r\n",
    });

    // 4. Create blob and download
    // Source: https://javascript.info/blob
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `workout-history-${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url); // Free memory

    setIsExporting(false);
  }

  return (
    <button onClick={handleExport} disabled={isExporting}>
      {isExporting ? "Exporting..." : "Export as CSV"}
    </button>
  );
}
```

### Pattern 4: Updating Search to Include Custom Exercises

**What:** Extend existing exercise search to include user's custom exercises

**When to use:** When user-created content should appear alongside system content

**Example:**
```typescript
// Source: Existing codebase pattern
import { eq, and, or, sql } from "drizzle-orm";

export async function searchExercises(
  query: string,
  locale: string,
  userId?: string // NEW: optional user ID
): Promise<ExerciseWithDisplay[]> {
  if (!query || query.trim() === "") {
    // Browse mode: all pre-loaded exercises + user's custom exercises
    const results = await db
      .select({
        id: exercises.id,
        canonicalName: exercises.canonicalName,
        muscleGroup: exercises.muscleGroup,
        equipment: exercises.equipment,
        displayName: exerciseAliases.alias,
      })
      .from(exercises)
      .leftJoin(
        exerciseAliases,
        and(
          eq(exerciseAliases.exerciseId, exercises.id),
          eq(exerciseAliases.language, locale),
          eq(exerciseAliases.isPrimary, true)
        )
      )
      .where(
        or(
          eq(exercises.isCustom, false), // All pre-loaded
          userId ? eq(exercises.userId, userId) : undefined // User's custom
        )
      )
      .orderBy(exercises.muscleGroup);

    return results;
  }

  // Search mode: same OR logic for custom exercises
  // ... similar pattern
}
```

### Anti-Patterns to Avoid

- **Throwing errors in Server Actions:** Return errors as data, not thrown exceptions. useActionState expects return values, not try/catch
- **Server-side CSV generation for exports:** Wastes server memory; client-side generation is faster and scales better
- **Forgetting URL.revokeObjectURL():** Creates memory leaks; always revoke blob URLs after download
- **Unique constraints without userId:** Custom exercises need user scoping or all users will conflict
- **Separate code paths for custom vs. pre-loaded exercises:** Both use same schema, same queries should work

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| CSV generation | Manual string concatenation with commas/quotes | PapaParse.unparse() | RFC 4180 compliance, handles edge cases (commas in data, quotes, newlines), escaping, tested by millions |
| Form validation | Manual FormData parsing and validation | Zod schemas with safeParse() | Type inference, composable schemas, internationalization support, consistent error shapes |
| User authentication in Server Actions | Manual session checking | Better Auth with headers pattern (existing) | Already integrated, secure, consistent |
| Blob downloads | Custom download implementations | URL.createObjectURL() + anchor click | Browser-native, works across all modern browsers, handles memory management |
| Unique constraint violations | Application-level duplicate checking | Database composite unique constraints | Race condition safe, enforced at DB level, works under concurrent writes |

**Key insight:** CSV generation is deceptively complex—proper quoting, escaping, RFC compliance, and edge cases (newlines in data, unicode) are all handled by PapaParse. Manual implementation leads to corrupted exports.

## Common Pitfalls

### Pitfall 1: Unique Constraint on canonicalName Only

**What goes wrong:** Multiple users can't create custom exercises with the same name (e.g., "Custom Bench Press")

**Why it happens:** Forgetting that custom exercises are user-scoped while pre-loaded exercises are global

**How to avoid:** Use composite unique constraint on (userId, canonicalName) instead of canonicalName alone

**Warning signs:** Test by having two different users create the same custom exercise name—second user should succeed, not get a conflict error

### Pitfall 2: Missing Custom Exercise Aliases

**What goes wrong:** Custom exercises don't show up in exercise selection or show as "undefined" in workout history

**Why it happens:** Pre-loaded exercises have exerciseAliases records for i18n, but custom exercises might skip this

**How to avoid:** When creating custom exercise, also insert primary alias record (at minimum in user's locale)

**Warning signs:** Custom exercises work in English but disappear when switching to zh-TW locale

### Pitfall 3: Forgetting to Revalidate After Custom Exercise Creation

**What goes wrong:** User creates custom exercise but it doesn't appear in exercise list until page refresh

**Why it happens:** Next.js caches pages; Server Actions must explicitly revalidate affected paths

**How to avoid:** Call `revalidatePath("/exercises")` after successful creation

**Warning signs:** User reports "I created an exercise but it's not showing up" until they refresh

### Pitfall 4: Large CSV Memory Issues

**What goes wrong:** Browser freezes or crashes when exporting years of workout data

**Why it happens:** Loading all data at once, holding blob in memory too long, not revoking URLs

**How to avoid:** For this phase, full client-side export is fine (personal workout data is small). For future scaling, consider pagination or streaming

**Warning signs:** Export works fine in development (small dataset) but times out or crashes for real users with 1+ year of data

### Pitfall 5: SQLite Error Handling in Server Actions

**What goes wrong:** Unique constraint violation crashes the form instead of showing user-friendly error

**Why it happens:** SQLite throws errors with `code` property, but not catching specific error codes

**How to avoid:** Wrap DB mutations in try/catch, check `error.code === "SQLITE_CONSTRAINT_UNIQUE"`

**Warning signs:** Generic "Failed to create exercise" error even when the real issue is duplicate name

## Code Examples

Verified patterns from official sources:

### Custom Exercise Creation Schema

```typescript
// Source: https://zod.dev/
import { z } from "zod";

export const createCustomExerciseSchema = z.object({
  name: z.string()
    .min(1, "Name is required")
    .max(100, "Name must be 100 characters or less")
    .trim(),
  muscleGroup: z.enum(["chest", "back", "shoulders", "arms", "legs", "core"], {
    errorMap: () => ({ message: "Please select a muscle group" }),
  }),
  equipment: z.enum(["barbell", "dumbbell", "cable", "machine", "bodyweight", "none"])
    .optional()
    .nullable(),
});

export type CreateCustomExerciseInput = z.infer<typeof createCustomExerciseSchema>;
```

### Drizzle Schema Update for User-Scoped Exercises

```typescript
// Source: https://orm.drizzle.team/docs/indexes-constraints
import { sqliteTable, text, integer, unique } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export const exercises = sqliteTable("exercises", {
  id: text("id").primaryKey(),
  canonicalName: text("canonical_name").notNull(),
  muscleGroup: text("muscle_group").notNull(),
  equipment: text("equipment"),
  isCustom: integer("is_custom", { mode: "boolean" }).notNull().default(false),
  userId: text("user_id"), // NULL for pre-loaded, user ID for custom
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (t) => ({
  // Allow same name across different users
  userExerciseUnique: unique().on(t.userId, t.canonicalName),
}));
```

### CSV Export Data Flattening

```typescript
// Source: PapaParse docs + existing codebase structure
export async function getWorkoutHistoryForExport(userId: string) {
  // Fetch nested workout data (existing query)
  const workouts = await getWorkoutHistoryWithPRs(userId, "en");

  // Flatten for CSV
  const flatData = workouts.flatMap(workout =>
    workout.exercises.flatMap(exercise =>
      exercise.sets.map(set => ({
        // One row per set
        date: workout.date,
        workoutNotes: workout.notes || "",
        exerciseName: exercise.displayName,
        muscleGroup: exercise.muscleGroup,
        equipment: exercise.equipment || "none",
        setNumber: set.setNumber,
        weight: set.weight,
        reps: set.reps,
        isPR: set.isPR ? "Yes" : "No",
      }))
    )
  );

  return flatData;
}
```

### Client-Side CSV Generation and Download

```typescript
// Source: https://context7.com/mholt/papaparse/llms.txt
import Papa from "papaparse";

function downloadCSV(data: any[], filename: string) {
  // Generate CSV string
  const csv = Papa.unparse(data, {
    quotes: false,
    delimiter: ",",
    header: true,
    newline: "\r\n",
    skipEmptyLines: false,
  });

  // Create blob and download
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // Clean up
  URL.revokeObjectURL(url);
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| useFormState (react-dom) | useActionState (react) | React 19 (2024) | Same API, different import; existing code uses correct pattern |
| Throwing errors in Server Actions | Return errors as data | Next.js 15+ (2024) | Better UX, works with useActionState, avoids Error Boundaries for expected errors |
| Server-side file generation | Client-side blob generation | Ongoing trend (2024-2026) | Reduces server load, faster for users, scales better |
| Manual validation | Zod + TypeScript inference | Industry standard (2023+) | Type safety end-to-end, less boilerplate |
| next-safe-action < v8 | next-safe-action v8 | 2024 | Middleware pattern, composable auth/validation, better DX |

**Deprecated/outdated:**
- `useFormState` from react-dom: Replaced by `useActionState` from react (but API is same)
- Throwing errors in Server Actions for validation failures: Return errors as data instead
- Global unique constraints on user-generated content: Use composite unique with userId

## Open Questions

1. **Should custom exercises support multiple languages (aliases)?**
   - What we know: Pre-loaded exercises have en + zh-TW aliases
   - What's unclear: Do users need to provide translations for custom exercises?
   - Recommendation: Phase 5 only requires single name (user's locale). User can create "Custom Bench Press" in English or "自定義臥推" in Chinese. Aliases can be added in future phase if needed.

2. **Maximum number of custom exercises per user?**
   - What we know: No limit currently, database can scale
   - What's unclear: Should we enforce a reasonable limit (e.g., 100 custom exercises)?
   - Recommendation: Start with no limit. Monitor in production. Most users won't create more than 10-20 custom exercises.

3. **CSV export date range filtering?**
   - What we know: Requirements say "export complete workout history"
   - What's unclear: For users with years of data, should we offer date range filtering?
   - Recommendation: Phase 5 exports everything. Add filtering in future if users request it (easy enhancement).

4. **Custom exercise deletion and orphaned sets?**
   - What we know: Sets reference exerciseId with foreign key
   - What's unclear: Should deletion be blocked if sets exist, or cascade delete?
   - Recommendation: Phase 5 doesn't include deletion (only creation). When added later, block deletion if sets exist (prevent data loss).

## Sources

### Primary (HIGH confidence)
- [Drizzle ORM - Indexes & Constraints](https://orm.drizzle.team/docs/indexes-constraints) - Composite unique constraints
- [PapaParse GitHub Docs](https://github.com/mholt/papaparse) - CSV generation and parsing
- [Zod Official Docs](https://zod.dev/) - Schema validation patterns
- [Next.js Forms Guide](https://nextjs.org/docs/app/guides/forms) - Server Actions + useActionState
- [Next.js Error Handling](https://nextjs.org/docs/app/getting-started/error-handling) - Error as data pattern

### Secondary (MEDIUM confidence)
- [MakerKit Next.js Server Actions Guide (2026)](https://makerkit.dev/blog/tutorials/nextjs-server-actions) - Production patterns
- [next-safe-action Validation Errors](https://next-safe-action.dev/docs/define-actions/validation-errors) - Error handling
- [Medium: Handling Forms in Next.js with Server Actions](https://medium.com/@sorayacantos/handling-forms-in-next-js-with-next-form-server-actions-useactionstate-and-zod-validation-15f9932b0a9e) - useActionState pattern
- [SQLite CREATE TABLE Docs](https://sqlite.org/lang_createtable.html) - Unique constraints
- [JavaScript.info Blob Guide](https://javascript.info/blob) - Blob download pattern

### Tertiary (LOW confidence)
- Various web search results on CSV best practices - Informational, not implementation-specific

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - All libraries verified via Context7 and official docs
- Architecture: HIGH - Patterns verified in existing codebase and official Next.js docs
- Pitfalls: MEDIUM-HIGH - Based on common issues in forums and GitHub discussions
- CSV export: HIGH - PapaParse is standard, client-side download pattern well-established
- Database constraints: HIGH - Drizzle ORM docs provide exact syntax

**Research date:** 2026-02-13
**Valid until:** 2026-04-13 (60 days - stable stack, established patterns)
