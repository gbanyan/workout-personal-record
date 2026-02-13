# Phase 3: Core Logging - Research

**Researched:** 2026-02-13
**Domain:** Workout logging with Server Actions, dynamic forms, and progressive overload display
**Confidence:** HIGH

## Summary

Phase 3 implements the core workout logging experience: creating workout sessions, adding exercises with multiple sets, and displaying previous session data for progressive overload reference. The architecture leverages Next.js 16 Server Actions with React 19's `useActionState` hook for progressive enhancement, ensuring forms work even without JavaScript. The mobile-first design prioritizes speed (target: <10 seconds per exercise) through smart defaults, pre-filled values from previous sessions, and optimistic UI updates.

Key architectural decisions include: (1) Server Actions with Zod validation for form handling and data mutations, (2) `useActionState` for progressive enhancement and server-side validation errors, (3) client-side dynamic array management for adding/removing sets with useState, (4) side-by-side display of previous session sets during logging, and (5) native HTML5 `<input type="date">` for workout date selection with mobile keyboard optimization using `inputmode="numeric"` for weight/reps inputs.

The "previous session reference" pattern is critical for progressive overload: when logging an exercise, the UI fetches and displays the user's most recent sets for that exercise alongside the current input form, enabling users to match or exceed previous performance without mental effort.

**Primary recommendation:** Use Server Actions with `useActionState` for workout creation/mutation, manage dynamic set arrays with client-side state (useState + map), pre-fill weight/reps from user's most recent session via server query, and display previous sets in a reference panel for progressive overload context. Validate with Zod on the server, use `revalidatePath` for cache invalidation after mutations.

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Next.js Server Actions | 16.1.5 | Form submission and data mutations | Official Next.js pattern for server-side mutations, supports progressive enhancement |
| React useActionState | 19 | Form state management with pending/error states | React 19 standard for Server Action integration, replaces useFormState |
| Zod | 4.3.6 (installed) | Server-side validation | Type-safe validation with FormData support, already in project |
| revalidatePath | 16.1.5 | Cache invalidation after mutations | Next.js built-in for invalidating cached routes after data changes |
| nanoid | latest (installed) | ID generation for workouts/sets | Already used in seed script, faster than UUID, smaller IDs |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| React useOptimistic | 19 | Optimistic UI updates | For instant feedback when adding sets (optional enhancement) |
| date-fns | latest | Date formatting and manipulation | If complex date calculations needed beyond native Date |
| inputmode attribute | HTML5 | Trigger numeric keyboard on mobile | For weight and reps inputs to improve mobile UX |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Server Actions | API Routes + fetch | Server Actions provide better progressive enhancement and simpler code |
| useState for sets | React Hook Form useFieldArray | useState is simpler for this use case; useFieldArray adds complexity for minimal benefit |
| Zod | Yup, Joi | Zod has better TypeScript integration and is already installed |
| revalidatePath | revalidateTag | revalidatePath is simpler when invalidating entire routes; tags for granular caching |

**Installation:**
```bash
# No new packages needed - all dependencies already installed
# Optional: date-fns if complex date logic required
npm install date-fns
```

## Architecture Patterns

### Recommended Project Structure
```
lib/
├── db/
│   ├── schema.ts           # Already exists (workouts, sets tables)
│   └── index.ts            # Already exists
├── queries/
│   ├── exercises.ts        # Already exists
│   └── workouts.ts         # NEW: Server-only workout queries
├── actions/
│   └── workouts.ts         # NEW: Server Actions for workout mutations
app/
├── [locale]/
│   └── (auth)/
│       └── workouts/
│           ├── page.tsx                    # NEW: Workout list (browse sessions)
│           ├── new/
│           │   └── page.tsx                # NEW: Create workout session
│           └── [workoutId]/
│               ├── page.tsx                # NEW: View/edit workout session
│               └── log/[exerciseId]/
│                   └── page.tsx            # NEW: Log sets for exercise
components/
├── workout-form.tsx                        # NEW: Client Component for workout creation
├── exercise-selector.tsx                   # NEW: Client Component to select exercise
└── set-logger.tsx                          # NEW: Client Component for logging sets
```

### Pattern 1: Server Action with useActionState for Workout Creation

**What:** Create a workout session using Server Action with progressive enhancement

**When to use:** Creating or updating workout sessions

**Example:**
```typescript
// Source: Context7 - Next.js v16.1.5 (https://github.com/vercel/next.js/blob/v16.1.5/docs/01-app/02-guides/forms.mdx)
// lib/actions/workouts.ts
'use server'

import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { workouts } from '@/lib/db/schema'
import { nanoid } from 'nanoid'

const createWorkoutSchema = z.object({
  userId: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), // YYYY-MM-DD
  notes: z.string().optional(),
})

export async function createWorkout(prevState: any, formData: FormData) {
  const validatedFields = createWorkoutSchema.safeParse({
    userId: formData.get('userId'),
    date: formData.get('date'),
    notes: formData.get('notes'),
  })

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      message: 'Invalid fields',
    }
  }

  const { userId, date, notes } = validatedFields.data

  try {
    const workoutId = nanoid()

    await db.insert(workouts).values({
      id: workoutId,
      userId,
      date,
      notes: notes || null,
    })

    revalidatePath('/[locale]/workouts')
    redirect(`/workouts/${workoutId}`)
  } catch (error) {
    return {
      message: 'Database error: Failed to create workout.',
    }
  }
}
```

**Client component:**
```typescript
// Source: Context7 - React (https://react.dev/blog/2024/12/05/react-19)
// components/workout-form.tsx
'use client'

import { useActionState } from 'react'
import { createWorkout } from '@/lib/actions/workouts'

export function WorkoutForm({ userId }: { userId: string }) {
  const initialState = { message: '', errors: {} }
  const [state, formAction, isPending] = useActionState(createWorkout, initialState)

  return (
    <form action={formAction}>
      <input type="hidden" name="userId" value={userId} />

      <label htmlFor="date">Date</label>
      <input
        type="date"
        id="date"
        name="date"
        required
        defaultValue={new Date().toISOString().split('T')[0]}
      />
      {state.errors?.date && <p className="text-red-500">{state.errors.date}</p>}

      <label htmlFor="notes">Notes (optional)</label>
      <textarea id="notes" name="notes" />

      <button type="submit" disabled={isPending}>
        {isPending ? 'Creating...' : 'Create Workout'}
      </button>

      {state.message && <p className="text-red-500">{state.message}</p>}
    </form>
  )
}
```

### Pattern 2: Dynamic Set Array Management with useState

**What:** Client-side array management for adding/removing sets in a workout

**When to use:** Logging multiple sets for an exercise

**Example:**
```typescript
// Source: WebSearch - React Hook Form patterns (https://react-hook-form.com/docs/usefieldarray)
// Adapted to useState pattern for simplicity
// components/set-logger.tsx
'use client'

import { useState } from 'react'

type Set = {
  id: string
  weight: number
  reps: number
  setNumber: number
}

export function SetLogger({ previousSets }: { previousSets: Set[] }) {
  const [sets, setSets] = useState<Set[]>([
    { id: nanoid(), weight: 0, reps: 0, setNumber: 1 }
  ])

  const addSet = () => {
    setSets([...sets, {
      id: nanoid(),
      weight: sets[sets.length - 1]?.weight || 0,
      reps: sets[sets.length - 1]?.reps || 0,
      setNumber: sets.length + 1,
    }])
  }

  const removeSet = (id: string) => {
    setSets(sets.filter(s => s.id !== id))
  }

  const updateSet = (id: string, field: 'weight' | 'reps', value: number) => {
    setSets(sets.map(s => s.id === id ? { ...s, [field]: value } : s))
  }

  return (
    <div>
      <div className="mb-4 p-4 bg-gray-100 rounded">
        <h3 className="font-semibold mb-2">Previous Session</h3>
        {previousSets.length > 0 ? (
          <div className="space-y-1">
            {previousSets.map((set, idx) => (
              <div key={idx} className="text-sm">
                Set {set.setNumber}: {set.weight}kg × {set.reps} reps
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-500">No previous data</p>
        )}
      </div>

      <div className="space-y-2">
        {sets.map((set, idx) => (
          <div key={set.id} className="flex gap-2 items-center">
            <span className="text-sm w-12">Set {idx + 1}</span>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="Weight"
              value={set.weight || ''}
              onChange={(e) => updateSet(set.id, 'weight', parseFloat(e.target.value) || 0)}
              className="flex-1 px-3 py-2 border rounded"
            />
            <span>kg</span>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="Reps"
              value={set.reps || ''}
              onChange={(e) => updateSet(set.id, 'reps', parseInt(e.target.value) || 0)}
              className="flex-1 px-3 py-2 border rounded"
            />
            <span>reps</span>
            {sets.length > 1 && (
              <button type="button" onClick={() => removeSet(set.id)}>×</button>
            )}
          </div>
        ))}
      </div>

      <button type="button" onClick={addSet} className="mt-2">
        + Add Set
      </button>
    </div>
  )
}
```

### Pattern 3: Fetching Previous Session Data for Pre-fill

**What:** Server query to fetch user's most recent sets for an exercise

**When to use:** When displaying the workout logging form for an exercise

**Example:**
```typescript
// lib/queries/workouts.ts
import 'server-only'
import { db } from '@/lib/db'
import { workouts, sets } from '@/lib/db/schema'
import { eq, and, desc } from 'drizzle-orm'

export async function getPreviousSetsForExercise(
  userId: string,
  exerciseId: string
) {
  // Find the most recent workout that included this exercise
  const previousSets = await db
    .select({
      id: sets.id,
      weight: sets.weight,
      reps: sets.reps,
      setNumber: sets.setNumber,
      workoutDate: workouts.date,
    })
    .from(sets)
    .innerJoin(workouts, eq(sets.workoutId, workouts.id))
    .where(
      and(
        eq(workouts.userId, userId),
        eq(sets.exerciseId, exerciseId)
      )
    )
    .orderBy(desc(workouts.date), sets.setNumber)
    .limit(10) // Limit to last 10 sets from most recent session

  return previousSets
}
```

**Server Component usage:**
```typescript
// app/[locale]/(auth)/workouts/[workoutId]/log/[exerciseId]/page.tsx
import { getPreviousSetsForExercise } from '@/lib/queries/workouts'
import { SetLogger } from '@/components/set-logger'

export default async function LogExercisePage({
  params
}: {
  params: Promise<{ workoutId: string; exerciseId: string }>
}) {
  const { workoutId, exerciseId } = await params
  // Get userId from session
  const userId = 'user-id' // From auth session

  const previousSets = await getPreviousSetsForExercise(userId, exerciseId)

  return (
    <div>
      <h1>Log Exercise</h1>
      <SetLogger previousSets={previousSets} workoutId={workoutId} exerciseId={exerciseId} />
    </div>
  )
}
```

### Pattern 4: Mobile-Optimized Numeric Input

**What:** Use `inputmode="numeric"` to trigger numeric keyboard on mobile

**When to use:** Weight and reps inputs for better mobile UX

**Example:**
```typescript
// Source: WebSearch - Mobile input best practices (http://mobileinputtypes.com/)
// Avoid type="number" due to accessibility issues; use type="text" + inputmode
<input
  type="text"
  inputMode="numeric"
  pattern="[0-9]*"
  placeholder="0"
  name="weight"
  className="..."
/>
```

### Pattern 5: Server Action with Array Validation (Multiple Sets)

**What:** Validate and insert multiple sets in a single Server Action

**When to use:** Submitting a workout log with multiple sets

**Example:**
```typescript
// lib/actions/workouts.ts
'use server'

import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { sets } from '@/lib/db/schema'
import { nanoid } from 'nanoid'

const setSchema = z.object({
  weight: z.coerce.number().positive(),
  reps: z.coerce.number().positive().int(),
  setNumber: z.coerce.number().positive().int(),
})

const logSetsSchema = z.object({
  workoutId: z.string(),
  exerciseId: z.string(),
  sets: z.array(setSchema).min(1),
})

export async function logSets(prevState: any, formData: FormData) {
  // Extract array data from FormData
  const setsData = []
  let index = 0

  while (formData.has(`sets[${index}].weight`)) {
    setsData.push({
      weight: formData.get(`sets[${index}].weight`),
      reps: formData.get(`sets[${index}].reps`),
      setNumber: index + 1,
    })
    index++
  }

  const validatedFields = logSetsSchema.safeParse({
    workoutId: formData.get('workoutId'),
    exerciseId: formData.get('exerciseId'),
    sets: setsData,
  })

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      message: 'Invalid fields',
    }
  }

  const { workoutId, exerciseId, sets: validatedSets } = validatedFields.data

  try {
    // Insert all sets in a transaction
    const setRecords = validatedSets.map((set) => ({
      id: nanoid(),
      workoutId,
      exerciseId,
      weight: set.weight,
      reps: set.reps,
      setNumber: set.setNumber,
    }))

    await db.insert(sets).values(setRecords)

    revalidatePath(`/workouts/${workoutId}`)
    redirect(`/workouts/${workoutId}`)
  } catch (error) {
    return {
      message: 'Database error: Failed to log sets.',
    }
  }
}
```

### Anti-Patterns to Avoid

- **Don't use `type="number"` for weight/reps inputs:** Accessibility issues and annoying stepper buttons on mobile. Use `type="text"` with `inputmode="numeric"` instead.
- **Don't fetch previous sets client-side:** Keep server-side for better SEO and initial load performance. Fetch in Server Component.
- **Don't use complex form libraries for simple dynamic arrays:** useState with map is sufficient for adding/removing sets. React Hook Form useFieldArray adds unnecessary complexity.
- **Don't forget progressive enhancement:** Server Actions work without JavaScript. Don't rely on client-side validation alone.
- **Don't invalidate too broadly:** Use `revalidatePath('/workouts/[id]')` not `revalidatePath('/')` to avoid unnecessary re-renders.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Form validation | Manual FormData parsing + error handling | Zod with safeParse | Type-safe, handles edge cases, integrates with TypeScript |
| Unique ID generation | Math.random() or Date.now() | nanoid | Collision-resistant, faster than UUID, already installed |
| Date input UI | Custom date picker component | HTML5 `<input type="date">` | Native mobile support, accessible, no dependencies |
| Cache invalidation | Manual cache clearing | revalidatePath/revalidateTag | Built into Next.js, handles Router Cache correctly |
| Progressive enhancement | Custom fetch + loading states | Server Actions + useActionState | Built-in pending states, works without JS |

**Key insight:** Server Actions + useActionState provide a complete solution for form handling with progressive enhancement built-in. The pattern eliminates the need for custom API routes, fetch wrappers, and manual loading state management. Forms work even if JavaScript fails to load.

## Common Pitfalls

### Pitfall 1: Using `type="number"` for Weight/Reps Inputs

**What goes wrong:** Users on mobile get annoying stepper buttons, screen readers may not announce values correctly, and the input allows non-numeric characters like 'e' (scientific notation).

**Why it happens:** Developers assume `type="number"` is the "correct" semantic choice for numeric data.

**How to avoid:** Use `type="text"` with `inputmode="numeric"` and `pattern="[0-9]*"` to trigger numeric keyboard on mobile while maintaining accessibility.

**Warning signs:** Users complain about stepper buttons appearing on mobile, or accessibility audits flag number inputs.

**Source:** [Accessible Number Input Best Practices](https://coywolf.com/news/web-development/accessible-number-input/) (MEDIUM confidence - WebSearch verified with accessibility guidelines)

### Pitfall 2: Not Pre-filling from Previous Session

**What goes wrong:** Users have to remember their previous weights/reps, slowing down logging and reducing progressive overload effectiveness.

**Why it happens:** Developer forgets to query previous session data or doesn't display it prominently.

**How to avoid:** Always query the user's most recent sets for the exercise being logged and either pre-fill the form or display previous values in a reference panel.

**Warning signs:** Users report having to check their workout history manually before logging current sets.

**Source:** [Progressive Overload Tracking Patterns](https://www.hevyapp.com/progressive-overload/) (MEDIUM confidence - WebSearch, app pattern research)

### Pitfall 3: Client-Side Only Validation

**What goes wrong:** Form works fine with JavaScript enabled, but fails silently or submits invalid data when JavaScript is disabled or slow to load.

**Why it happens:** Developer only validates in client component, forgetting progressive enhancement.

**How to avoid:** Always validate in Server Action with Zod. Client-side validation is optional progressive enhancement, not a replacement for server validation.

**Warning signs:** Forms break when JavaScript is disabled, or invalid data appears in database.

### Pitfall 4: Not Managing Set Numbers Correctly

**What goes wrong:** After removing a set, set numbers are non-sequential (Set 1, Set 3, Set 4) or duplicated.

**Why it happens:** Using static setNumber values instead of recalculating based on array index.

**How to avoid:** Generate setNumber dynamically from array index when rendering and when submitting to server: `sets.map((set, idx) => ({ ...set, setNumber: idx + 1 }))`.

**Warning signs:** Database has gaps in set numbers, or UI shows "Set 1, Set 3, Set 5".

### Pitfall 5: Forgetting to Revalidate After Mutations

**What goes wrong:** User logs sets, navigates back to workout page, but new sets don't appear until page refresh.

**Why it happens:** Developer forgets to call `revalidatePath` after inserting sets.

**How to avoid:** Always call `revalidatePath` after successful mutations in Server Actions: `revalidatePath('/workouts/[id]')`.

**Warning signs:** Users report "data not updating" or "need to refresh to see changes".

**Source:** [Next.js revalidatePath Documentation](https://nextjs.org/docs/app/api-reference/functions/revalidatePath) (HIGH confidence - official Next.js docs)

### Pitfall 6: Invalid Date Format in Database

**What goes wrong:** Date queries fail or return incorrect results because dates are stored inconsistently.

**Why it happens:** JavaScript Date.toString() produces different formats than ISO strings.

**How to avoid:** Always use `new Date().toISOString().split('T')[0]` for YYYY-MM-DD format or store as ISO timestamp and format on read.

**Warning signs:** Date-based queries return unexpected results, or dates display incorrectly.

## Code Examples

Verified patterns from official sources:

### Server Action with useActionState (Complete Example)

```typescript
// Source: Context7 - Next.js v16.1.5 (https://github.com/vercel/next.js/blob/v16.1.5/docs/01-app/02-guides/forms.mdx)
// lib/actions/workouts.ts
'use server'

import { z } from 'zod'
import { revalidatePath } from 'next/cache'

const schema = z.object({
  workoutId: z.string(),
  exerciseId: z.string(),
  weight: z.coerce.number().positive(),
  reps: z.coerce.number().positive().int(),
})

export async function addSet(prevState: any, formData: FormData) {
  const validatedFields = schema.safeParse({
    workoutId: formData.get('workoutId'),
    exerciseId: formData.get('exerciseId'),
    weight: formData.get('weight'),
    reps: formData.get('reps'),
  })

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
    }
  }

  // Insert into database
  // ... db logic

  revalidatePath('/workouts/[id]')
  return { message: 'Set added successfully' }
}
```

### Client Form with useActionState

```typescript
// Source: Context7 - React (https://react.dev/blog/2024/12/05/react-19)
'use client'

import { useActionState } from 'react'
import { addSet } from '@/lib/actions/workouts'

export function SetForm({ workoutId, exerciseId }) {
  const [state, formAction, isPending] = useActionState(addSet, { errors: {} })

  return (
    <form action={formAction}>
      <input type="hidden" name="workoutId" value={workoutId} />
      <input type="hidden" name="exerciseId" value={exerciseId} />

      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        name="weight"
        placeholder="Weight (kg)"
      />
      {state.errors?.weight && <p>{state.errors.weight}</p>}

      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        name="reps"
        placeholder="Reps"
      />
      {state.errors?.reps && <p>{state.errors.reps}</p>}

      <button type="submit" disabled={isPending}>
        {isPending ? 'Adding...' : 'Add Set'}
      </button>
    </form>
  )
}
```

### Dynamic Sets Array with useState

```typescript
// Source: WebSearch - React patterns (https://medium.com/@pawan2505/form-handling-in-reactjs-dynamic-form-components-and-validation-5691fd550e32)
'use client'

import { useState } from 'react'

export function SetsLogger() {
  const [sets, setSets] = useState([{ weight: 0, reps: 0 }])

  const addSet = () => {
    setSets([...sets, { weight: 0, reps: 0 }])
  }

  const removeSet = (index: number) => {
    setSets(sets.filter((_, i) => i !== index))
  }

  const updateSet = (index: number, field: 'weight' | 'reps', value: number) => {
    const updated = [...sets]
    updated[index][field] = value
    setSets(updated)
  }

  return (
    <div>
      {sets.map((set, index) => (
        <div key={index}>
          <input
            type="text"
            inputMode="numeric"
            value={set.weight || ''}
            onChange={(e) => updateSet(index, 'weight', parseFloat(e.target.value) || 0)}
          />
          <input
            type="text"
            inputMode="numeric"
            value={set.reps || ''}
            onChange={(e) => updateSet(index, 'reps', parseInt(e.target.value) || 0)}
          />
          <button onClick={() => removeSet(index)}>Remove</button>
        </div>
      ))}
      <button onClick={addSet}>Add Set</button>
    </div>
  )
}
```

### Querying Previous Sets

```typescript
// lib/queries/workouts.ts
import 'server-only'
import { db } from '@/lib/db'
import { workouts, sets } from '@/lib/db/schema'
import { eq, and, desc } from 'drizzle-orm'

export async function getPreviousSetsForExercise(
  userId: string,
  exerciseId: string
) {
  const results = await db
    .select({
      weight: sets.weight,
      reps: sets.reps,
      setNumber: sets.setNumber,
    })
    .from(sets)
    .innerJoin(workouts, eq(sets.workoutId, workouts.id))
    .where(
      and(
        eq(workouts.userId, userId),
        eq(sets.exerciseId, exerciseId)
      )
    )
    .orderBy(desc(workouts.date), sets.setNumber)
    .limit(10)

  return results
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| useFormState | useActionState | React 19 (2024) | Better TypeScript support, clearer naming |
| Client-side forms + API routes | Server Actions | Next.js 13-16 (2023-2025) | Progressive enhancement, simpler code, no API routes |
| React Hook Form for all forms | useState for simple arrays | 2024-2025 | Reduced bundle size, simpler mental model for basic cases |
| Custom loading states | useActionState pending | React 19 (2024) | Built-in pending state, less boilerplate |
| Manual revalidation | revalidatePath/revalidateTag | Next.js 13+ (2023) | Automatic cache invalidation, fewer bugs |

**Deprecated/outdated:**
- **useFormState:** Replaced by useActionState in React 19
- **API Routes for mutations:** Server Actions are now the standard pattern
- **type="number" for numeric inputs:** Accessibility concerns; use type="text" + inputmode

## Open Questions

1. **Optimistic updates for set logging**
   - What we know: React 19 provides useOptimistic hook for instant UI updates
   - What's unclear: Is the added complexity worth it for workout logging, or is server-side validation + revalidatePath sufficient?
   - Recommendation: Start with Server Actions + revalidatePath (simpler), add useOptimistic in a future enhancement if users report slow feedback

2. **Exercise selection UI pattern**
   - What we know: Phase 2 has exercise browsing with search
   - What's unclear: Should exercise selection during workout logging use a modal, inline search, or separate page?
   - Recommendation: Use separate page (/workouts/[id]/add-exercise) for simplicity, can optimize to modal later if UX testing shows need

3. **Rest timer integration**
   - What we know: Many fitness apps include rest timers between sets
   - What's unclear: Is this a must-have for Phase 3 or can it be deferred to Phase 4/5?
   - Recommendation: Defer to Phase 4 (not in current requirements), focus on core logging first

4. **Weight unit conversion (kg vs lbs)**
   - What we know: Database stores weight as integer (assumed kg)
   - What's unclear: Should Phase 3 support lbs input with conversion, or is kg-only acceptable?
   - Recommendation: Implement kg-only for Phase 3, add unit preference in Phase 5 if needed

5. **Editing vs. deleting sets**
   - What we know: Users may make mistakes while logging
   - What's unclear: Should sets be editable after submission, or only deletable?
   - Recommendation: Implement edit functionality from start (update Server Action), prevents frustration from typos

## Sources

### Primary (HIGH confidence)
- [Next.js 16 Server Actions Guide](https://nextjs.org/docs/app/getting-started/updating-data) - Server Actions, forms, progressive enhancement
- [Next.js 16 Forms Documentation](https://nextjs.org/docs/app/guides/forms) - Form handling patterns
- [React 19 useActionState Documentation](https://react.dev/blog/2024/12/05/react-19) - useActionState hook usage
- [React 19 useOptimistic Documentation](https://react.dev/blog/2024/04/25/react-19) - Optimistic updates pattern
- [Next.js revalidatePath API](https://nextjs.org/docs/app/api-reference/functions/revalidatePath) - Cache invalidation
- [Zod Documentation](https://zod.dev/) - Schema validation

### Secondary (MEDIUM confidence)
- [Makerkit Next.js Server Actions Guide (2026)](https://makerkit.dev/blog/tutorials/nextjs-server-actions) - Server Actions patterns and best practices
- [Fitness App UX Design Principles](https://stormotion.io/blog/fitness-app-ux/) - Mobile-first workout logging patterns
- [Progressive Overload Tracking - Hevy](https://www.hevyapp.com/progressive-overload/) - Display previous sets pattern
- [Accessible Number Input Guide](https://coywolf.com/news/web-development/accessible-number-input/) - inputmode best practices
- [Mobile Input Types Reference](http://mobileinputtypes.com/) - Mobile keyboard triggers
- [React Hook Form useFieldArray](https://react-hook-form.com/docs/usefieldarray) - Dynamic array patterns
- [NanoID vs UUID Performance](https://prabeshthapa.medium.com/optimizing-your-system-with-the-right-unique-id-uuid-ulid-or-nanoid-78bf8b7bf200) - ID generation comparison
- [Date Input UX Guidelines - NN/G](https://www.nngroup.com/articles/date-input/) - Date picker best practices

### Tertiary (LOW confidence)
- Various Medium articles on React form state management - Patterns are consistent but not official sources
- Fitness app case studies - Useful for UI patterns but not technical authority

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - Context7 verified for Next.js 16, React 19; Zod already installed
- Architecture: HIGH - Official Next.js and React docs provide clear Server Action patterns
- Pitfalls: MEDIUM - Based on official docs (revalidation, inputmode) and community experience (type="number" issues)

**Research date:** 2026-02-13
**Valid until:** 2026-03-15 (30 days - stable stack, React 19 and Next.js 16 patterns well-established)
