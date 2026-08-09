import "server-only";

import { and, asc, desc, eq, gte, sql } from "drizzle-orm";
import { format, subMonths } from "date-fns";
import { db } from "@/lib/db";
import {
  exerciseAliases,
  exerciseMetadata,
  exercises,
  sets,
  workoutExercises,
  workouts,
} from "@/lib/db/schema";
import { requireUserId } from "@/lib/auth/session";
import {
  calculateTrainingAnalytics,
  normalizeTargetDate,
  sanitizeTrainingRows,
  trainingAnalyticsFallback,
  type TrainingAnalytics,
  type TrainingAnalyticsOptions,
} from "@/lib/training";

// All derived load metrics use kilograms. Original load/loadUnit remain in
// export/detail rows so conversion never destroys the user's entered value.
const loadKgSql = sql<number>`CASE
  WHEN ${sets.loadUnit} = 'lb' THEN CAST(${sets.load} AS REAL) * 0.45359237
  WHEN ${sets.loadUnit} = 'kg' THEN CAST(${sets.load} AS REAL)
  ELSE 0
END`;

export async function getWorkoutHistoryWithPRsForUser(userId: string, locale: string) {
  const rows = await db
    .select({
      workoutId: workouts.id,
      workoutDate: workouts.date,
      workoutNotes: workouts.notes,
      setId: sets.id,
      load: sets.load,
      loadUnit: sets.loadUnit,
      loadKg: loadKgSql.as("load_kg"),
      reps: sets.reps,
      durationSeconds: sets.durationSeconds,
      distance: sets.distance,
      distanceUnit: sets.distanceUnit,
      setNumber: sets.setNumber,
      exerciseId: exercises.id,
      displayName: sql<string>`COALESCE(${exerciseAliases.alias}, ${exercises.canonicalName})`.as(
        "display_name"
      ),
      maxLoadKgForReps: sql<number>`MAX(${loadKgSql}) OVER (
        PARTITION BY ${workoutExercises.exerciseId}, ${sets.reps}
      )`.as("max_load_kg_for_reps"),
    })
    .from(sets)
    .innerJoin(workoutExercises, eq(sets.workoutExerciseId, workoutExercises.id))
    .innerJoin(workouts, eq(workoutExercises.workoutId, workouts.id))
    .innerJoin(exercises, eq(workoutExercises.exerciseId, exercises.id))
    .leftJoin(
      exerciseAliases,
      and(
        eq(exerciseAliases.exerciseId, exercises.id),
        eq(exerciseAliases.language, locale),
        eq(exerciseAliases.isPrimary, true)
      )
    )
    .where(and(eq(workouts.userId, userId), eq(sets.completed, true)))
    .orderBy(desc(workouts.date), asc(workoutExercises.position), asc(sets.setNumber));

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
            load: string;
            loadUnit: string;
            reps: number | null;
            durationSeconds: number | null;
            distance: string | null;
            distanceUnit: string;
            setNumber: number;
            isPR: boolean;
          }>;
        }
      >;
    }
  >();

  for (const row of rows) {
    if (!workoutsMap.has(row.workoutId)) {
      workoutsMap.set(row.workoutId, {
        id: row.workoutId,
        date: row.workoutDate,
        notes: row.workoutNotes,
        exercises: new Map(),
      });
    }

    const workout = workoutsMap.get(row.workoutId)!;
    if (!workout.exercises.has(row.exerciseId)) {
      workout.exercises.set(row.exerciseId, {
        exerciseId: row.exerciseId,
        displayName: row.displayName,
        sets: [],
      });
    }

    workout.exercises.get(row.exerciseId)!.sets.push({
      id: row.setId,
      weight: Number(row.load),
      load: row.load,
      loadUnit: row.loadUnit,
      reps: row.reps,
      durationSeconds: row.durationSeconds,
      distance: row.distance,
      distanceUnit: row.distanceUnit ?? "km",
      setNumber: row.setNumber,
      isPR: row.loadKg === row.maxLoadKgForReps && row.loadKg > 0,
    });
  }

  return Array.from(workoutsMap.values()).map((workout) => ({
    id: workout.id,
    date: workout.date,
    notes: workout.notes,
    exercises: Array.from(workout.exercises.values()),
  }));
}

/** The requested user id is not an authorization input. */
export async function getWorkoutHistoryWithPRs(
  _requestedUserId: string,
  locale: string
) {
  return getWorkoutHistoryWithPRsForUser(await requireUserId(), locale);
}

export async function getExerciseProgressionForUser(
  userId: string,
  exerciseId: string,
  monthsBack = 6
) {
  const safeMonths = Number.isFinite(monthsBack)
    ? Math.min(Math.max(Math.trunc(monthsBack), 1), 60)
    : 6;
  const startDate = format(subMonths(new Date(), safeMonths), "yyyy-MM-dd");

  const results = await db
    .select({
      date: workouts.date,
      load: sets.load,
      loadUnit: sets.loadUnit,
      loadKg: loadKgSql.as("load_kg"),
    })
    .from(sets)
    .innerJoin(workoutExercises, eq(sets.workoutExerciseId, workoutExercises.id))
    .innerJoin(workouts, eq(workoutExercises.workoutId, workouts.id))
    .where(
      and(
        eq(workouts.userId, userId),
        eq(workoutExercises.exerciseId, exerciseId),
        eq(sets.completed, true),
        gte(workouts.date, startDate)
      )
    )
    .orderBy(asc(workouts.date), asc(sets.setNumber));

  const dailyMaxMap = new Map<string, number>();
  for (const row of results) {
    const currentMax = dailyMaxMap.get(row.date) ?? 0;
    if (row.loadKg > currentMax) {
      dailyMaxMap.set(row.date, row.loadKg);
    }
  }

  return Array.from(dailyMaxMap.entries())
    .map(([date, weight]) => ({
      date,
      weight,
      weightUnit: "kg",
      dateLabel: format(new Date(date), "MMM d"),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export async function getExerciseProgression(
  _requestedUserId: string,
  exerciseId: string,
  monthsBack = 6
) {
  return getExerciseProgressionForUser(await requireUserId(), exerciseId, monthsBack);
}

export async function getVolumeTrendForUser(
  userId: string,
  monthsBack = 3,
  exerciseId?: string
) {
  const safeMonths = Number.isFinite(monthsBack)
    ? Math.min(Math.max(Math.trunc(monthsBack), 1), 60)
    : 3;
  const startDate = format(subMonths(new Date(), safeMonths), "yyyy-MM-dd");

  const results = await db
    .select({
      date: workouts.date,
      // Bodyweight/none sets have no numeric load and intentionally contribute
      // zero rather than being mixed into a kilogram volume metric.
      volume: sql<number>`SUM((${loadKgSql}) * COALESCE(${sets.reps}, 0))`.as("volume"),
      setCount: sql<number>`COUNT(${sets.id})`.as("set_count"),
    })
    .from(sets)
    .innerJoin(workoutExercises, eq(sets.workoutExerciseId, workoutExercises.id))
    .innerJoin(workouts, eq(workoutExercises.workoutId, workouts.id))
    .where(
      and(
        eq(workouts.userId, userId),
        eq(sets.completed, true),
        gte(workouts.date, startDate),
        exerciseId ? eq(workoutExercises.exerciseId, exerciseId) : undefined
      )
    )
    .groupBy(workouts.date)
    .orderBy(asc(workouts.date));

  return results.map((row) => ({
    date: row.date,
    dateLabel: format(new Date(row.date), "MMM d"),
    volume: row.volume,
    volumeUnit: "kg",
    sets: row.setCount,
  }));
}

export async function getVolumeTrend(
  _requestedUserId: string,
  monthsBack = 3,
  exerciseId?: string
) {
  return getVolumeTrendForUser(await requireUserId(), monthsBack, exerciseId);
}

/**
 * Typed rolling training statistics. This is additive; the existing progress
 * query return types above are intentionally unchanged.
 */
export async function getTrainingAnalyticsForUser(
  userId: string,
  options: TrainingAnalyticsOptions = {}
): Promise<TrainingAnalytics> {
  const targetDate = normalizeTargetDate(options.targetDate);
  const target = new Date(`${targetDate.slice(0, 10)}T00:00:00Z`);
  const startDate = format(new Date(target.getTime() - 27 * 86_400_000), "yyyy-MM-dd");

  try {
    const rows = await db
      .select({
        workoutId: workouts.id,
        workoutDate: workouts.date,
        exerciseId: exercises.id,
        exerciseType: exercises.exerciseType,
        // Optional foundation fields are intentionally adapted in the pure
        // boundary rather than referenced here until that migration lands.
        muscleGroup: exercises.muscleGroup,
        primaryMuscles: exerciseMetadata.primaryMuscles,
        secondaryMuscles: exerciseMetadata.secondaryMuscles,
        setType: sets.setType,
        completed: sets.completed,
        load: sets.load,
        loadUnit: sets.loadUnit,
        reps: sets.reps,
        durationSeconds: sets.durationSeconds,
        distance: sets.distance,
        distanceUnit: sets.distanceUnit,
        createdAt: sets.createdAt,
      })
      .from(sets)
      .innerJoin(workoutExercises, eq(sets.workoutExerciseId, workoutExercises.id))
      .innerJoin(workouts, eq(workoutExercises.workoutId, workouts.id))
      .innerJoin(exercises, eq(workoutExercises.exerciseId, exercises.id))
      .leftJoin(exerciseMetadata, eq(exerciseMetadata.exerciseId, exercises.id))
      .where(and(eq(workouts.userId, userId), gte(workouts.date, startDate)));

    return calculateTrainingAnalytics(sanitizeTrainingRows(rows), {
      ...options,
      targetDate,
    });
  } catch {
    return trainingAnalyticsFallback(targetDate);
  }
}

/** The requested user id is not an authorization input. */
export async function getTrainingAnalytics(
  _requestedUserId: string,
  options: TrainingAnalyticsOptions = {}
): Promise<TrainingAnalytics> {
  return getTrainingAnalyticsForUser(await requireUserId(), options);
}

/** Statistics naming aliases for consumers that use the product terminology. */
export const getTrainingStatisticsForUser = getTrainingAnalyticsForUser;
export const getTrainingStatistics = getTrainingAnalytics;
