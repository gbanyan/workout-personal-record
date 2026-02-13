import "server-only";
import { db } from "@/lib/db";
import { workouts, sets, exercises, exerciseAliases } from "@/lib/db/schema";
import { eq, and, desc, sql, lt, ne } from "drizzle-orm";

/**
 * Get all workouts for a user ordered by date descending
 * Each workout includes the count of distinct exercises
 */
export async function getUserWorkouts(userId: string) {
  const results = await db
    .select({
      id: workouts.id,
      date: workouts.date,
      notes: workouts.notes,
      createdAt: workouts.createdAt,
      exerciseCount: sql<number>`COUNT(DISTINCT ${sets.exerciseId})`.as(
        "exercise_count"
      ),
    })
    .from(workouts)
    .leftJoin(sets, eq(sets.workoutId, workouts.id))
    .where(eq(workouts.userId, userId))
    .groupBy(workouts.id)
    .orderBy(desc(workouts.date));

  return results;
}

/**
 * Get a single workout with all its sets grouped by exercise
 * Includes exercise display names based on locale
 */
export async function getWorkoutWithSets(workoutId: string, locale: string) {
  // First, get the workout metadata
  const workout = await db
    .select({
      id: workouts.id,
      date: workouts.date,
      notes: workouts.notes,
    })
    .from(workouts)
    .where(eq(workouts.id, workoutId))
    .limit(1);

  if (workout.length === 0) {
    return null;
  }

  // Get all sets with exercise info
  const setsData = await db
    .select({
      setId: sets.id,
      weight: sets.weight,
      reps: sets.reps,
      setNumber: sets.setNumber,
      exerciseId: exercises.id,
      muscleGroup: exercises.muscleGroup,
      equipment: exercises.equipment,
      displayName: exerciseAliases.alias,
    })
    .from(sets)
    .innerJoin(exercises, eq(sets.exerciseId, exercises.id))
    .innerJoin(
      exerciseAliases,
      and(
        eq(exerciseAliases.exerciseId, exercises.id),
        eq(exerciseAliases.language, locale),
        eq(exerciseAliases.isPrimary, true)
      )
    )
    .where(eq(sets.workoutId, workoutId))
    .orderBy(exercises.id, sets.setNumber);

  // Group sets by exercise
  const exercisesMap = new Map<
    string,
    {
      exerciseId: string;
      displayName: string;
      muscleGroup: string;
      equipment: string | null;
      sets: Array<{
        id: string;
        weight: number;
        reps: number;
        setNumber: number;
      }>;
    }
  >();

  for (const row of setsData) {
    if (!exercisesMap.has(row.exerciseId)) {
      exercisesMap.set(row.exerciseId, {
        exerciseId: row.exerciseId,
        displayName: row.displayName,
        muscleGroup: row.muscleGroup,
        equipment: row.equipment,
        sets: [],
      });
    }

    exercisesMap.get(row.exerciseId)!.sets.push({
      id: row.setId,
      weight: row.weight,
      reps: row.reps,
      setNumber: row.setNumber,
    });
  }

  return {
    id: workout[0].id,
    date: workout[0].date,
    notes: workout[0].notes,
    exercises: Array.from(exercisesMap.values()),
  };
}

/**
 * Get previous sets for an exercise from the most recent workout
 * Returns all sets from the single most recent session (not scattered across sessions)
 */
export async function getPreviousSetsForExercise(
  userId: string,
  exerciseId: string,
  excludeWorkoutId?: string
) {
  // Find the most recent workout that included this exercise
  const recentWorkoutQuery = db
    .select({
      workoutId: sets.workoutId,
      workoutDate: workouts.date,
    })
    .from(sets)
    .innerJoin(workouts, eq(sets.workoutId, workouts.id))
    .where(
      and(
        eq(workouts.userId, userId),
        eq(sets.exerciseId, exerciseId),
        excludeWorkoutId ? ne(workouts.id, excludeWorkoutId) : undefined
      )
    )
    .orderBy(desc(workouts.date))
    .limit(1);

  const recentWorkout = await recentWorkoutQuery;

  if (recentWorkout.length === 0) {
    return [];
  }

  // Get all sets from that workout for this exercise
  const previousSets = await db
    .select({
      weight: sets.weight,
      reps: sets.reps,
      setNumber: sets.setNumber,
    })
    .from(sets)
    .where(
      and(
        eq(sets.workoutId, recentWorkout[0].workoutId),
        eq(sets.exerciseId, exerciseId)
      )
    )
    .orderBy(sets.setNumber);

  return previousSets;
}
