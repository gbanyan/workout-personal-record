import "server-only";
import { db } from "@/lib/db";
import { workouts, sets, exercises, exerciseAliases } from "@/lib/db/schema";
import { eq, and, desc, sql, gte } from "drizzle-orm";
import { format, subMonths } from "date-fns";

/**
 * Get workout history with personal records (PRs) marked
 * Uses window functions to find max weight per exercise per rep count
 */
export async function getWorkoutHistoryWithPRs(userId: string, locale: string) {
  // Get all sets with exercise info and max weight per exercise per rep count
  const setsData = await db
    .select({
      workoutId: workouts.id,
      workoutDate: workouts.date,
      workoutNotes: workouts.notes,
      setId: sets.id,
      weight: sets.weight,
      reps: sets.reps,
      setNumber: sets.setNumber,
      exerciseId: exercises.id,
      displayName: exerciseAliases.alias,
      maxWeightForReps: sql<number>`MAX(${sets.weight}) OVER (PARTITION BY ${sets.exerciseId}, ${sets.reps})`.as(
        "max_weight_for_reps"
      ),
    })
    .from(sets)
    .innerJoin(workouts, eq(sets.workoutId, workouts.id))
    .innerJoin(exercises, eq(sets.exerciseId, exercises.id))
    .innerJoin(
      exerciseAliases,
      and(
        eq(exerciseAliases.exerciseId, exercises.id),
        eq(exerciseAliases.language, locale),
        eq(exerciseAliases.isPrimary, true)
      )
    )
    .where(eq(workouts.userId, userId))
    .orderBy(desc(workouts.date), sets.setNumber);

  // Group results into nested structure: workouts -> exercises -> sets
  const workoutsMap = new Map<
    string,
    {
      id: string;
      date: string;
      notes: string | null;
      exercises: Map<
        string,
        {
          exerciseId: string;
          displayName: string;
          sets: Array<{
            id: string;
            weight: number;
            reps: number;
            setNumber: number;
            isPR: boolean;
          }>;
        }
      >;
    }
  >();

  for (const row of setsData) {
    // Get or create workout entry
    if (!workoutsMap.has(row.workoutId)) {
      workoutsMap.set(row.workoutId, {
        id: row.workoutId,
        date: row.workoutDate,
        notes: row.workoutNotes,
        exercises: new Map(),
      });
    }

    const workout = workoutsMap.get(row.workoutId)!;

    // Get or create exercise entry within workout
    if (!workout.exercises.has(row.exerciseId)) {
      workout.exercises.set(row.exerciseId, {
        exerciseId: row.exerciseId,
        displayName: row.displayName,
        sets: [],
      });
    }

    // Add set to exercise, marking if it's a PR
    workout.exercises.get(row.exerciseId)!.sets.push({
      id: row.setId,
      weight: row.weight,
      reps: row.reps,
      setNumber: row.setNumber,
      isPR: row.weight === row.maxWeightForReps,
    });
  }

  // Convert Maps to arrays for return
  return Array.from(workoutsMap.values()).map((workout) => ({
    id: workout.id,
    date: workout.date,
    notes: workout.notes,
    exercises: Array.from(workout.exercises.values()),
  }));
}

/**
 * Get exercise weight progression over time
 * Returns daily max weight for a specific exercise
 */
export async function getExerciseProgression(
  userId: string,
  exerciseId: string,
  monthsBack: number = 6
) {
  const startDate = format(subMonths(new Date(), monthsBack), "yyyy-MM-dd");

  const results = await db
    .select({
      date: workouts.date,
      weight: sets.weight,
    })
    .from(sets)
    .innerJoin(workouts, eq(sets.workoutId, workouts.id))
    .where(
      and(
        eq(workouts.userId, userId),
        eq(sets.exerciseId, exerciseId),
        gte(workouts.date, startDate)
      )
    )
    .orderBy(workouts.date, sets.setNumber);

  // Group by date and take max weight per day
  const dailyMaxMap = new Map<string, number>();

  for (const row of results) {
    const currentMax = dailyMaxMap.get(row.date) || 0;
    if (row.weight > currentMax) {
      dailyMaxMap.set(row.date, row.weight);
    }
  }

  // Convert to array with formatted date labels
  return Array.from(dailyMaxMap.entries())
    .map(([date, weight]) => ({
      date,
      weight,
      dateLabel: format(new Date(date), "MMM d"),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Get total volume trend over time
 * Volume = SUM(weight * reps) per workout date
 */
export async function getVolumeTrend(
  userId: string,
  monthsBack: number = 3,
  exerciseId?: string
) {
  const startDate = format(subMonths(new Date(), monthsBack), "yyyy-MM-dd");

  const results = await db
    .select({
      date: workouts.date,
      volume: sql<number>`SUM(${sets.weight} * ${sets.reps})`.as("volume"),
      setCount: sql<number>`COUNT(${sets.id})`.as("set_count"),
    })
    .from(sets)
    .innerJoin(workouts, eq(sets.workoutId, workouts.id))
    .where(
      and(
        eq(workouts.userId, userId),
        gte(workouts.date, startDate),
        exerciseId ? eq(sets.exerciseId, exerciseId) : undefined
      )
    )
    .groupBy(workouts.date)
    .orderBy(workouts.date);

  // Format results with date labels
  return results.map((row) => ({
    date: row.date,
    dateLabel: format(new Date(row.date), "MMM d"),
    volume: row.volume,
    sets: row.setCount,
  }));
}
