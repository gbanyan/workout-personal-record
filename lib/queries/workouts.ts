import "server-only";

import { nanoid } from "nanoid";
import { and, asc, desc, eq, exists, ne, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  exercises,
  exerciseAliases,
  sets,
  workoutExercises,
  workouts,
} from "@/lib/db/schema";
import { requireUserId } from "@/lib/auth/session";
import { normalizeDecimal } from "@/lib/db/decimal";

export type LoggedSetInput = {
  load: string;
  loadUnit?: string;
  reps?: number | null;
  setType?: string;
  rpe?: number | null;
  rir?: number | null;
  restSeconds?: number | null;
  durationSeconds?: number | null;
  distance?: string | null;
  distanceUnit?: string | null;
  heartRateAvg?: number | null;
  heartRateMax?: number | null;
  calories?: number | null;
  side?: string | null;
  tempo?: string | null;
  notes?: string | null;
  completed?: boolean;
};

export type ActivityType = "strength" | "cardio" | "hiit";

export type WorkoutSetView = {
  id: string;
  setNumber: number;
  weight: number;
  load: string;
  loadUnit: string;
  reps: number | null;
  setType: string;
  rpe: number | null;
  rir: number | null;
  restSeconds: number | null;
  durationSeconds: number | null;
  distance: string | null;
  distanceUnit: string;
  heartRateAvg: number | null;
  heartRateMax: number | null;
  calories: number | null;
  side: string | null;
  tempo: string | null;
  notes: string | null;
  completed: boolean;
};

function toSetView(row: {
  id: string;
  setNumber: number;
  load: string;
  loadUnit: string;
  reps: number | null;
  setType: string;
  rpe: number | null;
  rir: number | null;
  restSeconds: number | null;
  durationSeconds: number | null;
  distance: string | null;
  distanceUnit: string;
  heartRateAvg: number | null;
  heartRateMax: number | null;
  calories: number | null;
  side: string | null;
  tempo: string | null;
  notes: string | null;
  completed: boolean;
}): WorkoutSetView {
  return {
    ...row,
    weight: Number(row.load),
  };
}

export type WorkoutWithSetsView = {
  id: string;
  date: string;
  startedAt: string | null;
  completedAt: string | null;
  timezone: string | null;
  bodyWeight: string | null;
  notes: string | null;
  exercises: Array<{
    id: string;
    exerciseId: string;
    position: number;
    supersetKey: string | null;
    displayName: string;
    muscleGroup: string;
    equipment: string | null;
    sets: WorkoutSetView[];
  }>;
};

export async function getUserWorkoutsForUser(userId: string) {
  return db
    .select({
      id: workouts.id,
      date: workouts.date,
      notes: workouts.notes,
      createdAt: workouts.createdAt,
      exerciseCount: sql<number>`COUNT(DISTINCT ${workoutExercises.exerciseId})`.as(
        "exercise_count"
      ),
    })
    .from(workouts)
    .leftJoin(workoutExercises, eq(workoutExercises.workoutId, workouts.id))
    .where(eq(workouts.userId, userId))
    .groupBy(workouts.id)
    .orderBy(desc(workouts.date), desc(workouts.createdAt));
}

/** The argument is retained for app compatibility but is never trusted. */
export async function getUserWorkouts(_requestedUserId?: string) {
  return getUserWorkoutsForUser(await requireUserId());
}

export async function getWorkoutWithSetsForUser(
  userId: string,
  workoutId: string,
  locale: string
): Promise<WorkoutWithSetsView | null> {
  const workout = await db
    .select({
      id: workouts.id,
      date: workouts.date,
      startedAt: workouts.startedAt,
      completedAt: workouts.completedAt,
      timezone: workouts.timezone,
      bodyWeight: workouts.bodyWeight,
      notes: workouts.notes,
    })
    .from(workouts)
    .where(and(eq(workouts.id, workoutId), eq(workouts.userId, userId)))
    .limit(1);

  if (workout.length === 0) {
    return null;
  }

  const rows = await db
    .select({
      workoutExerciseId: workoutExercises.id,
      exerciseId: exercises.id,
      position: workoutExercises.position,
      supersetKey: workoutExercises.supersetKey,
      muscleGroup: exercises.muscleGroup,
      equipment: exercises.equipment,
      displayName: sql<string>`COALESCE(${exerciseAliases.alias}, ${exercises.canonicalName})`.as(
        "display_name"
      ),
      setId: sets.id,
      setNumber: sets.setNumber,
      load: sets.load,
      loadUnit: sets.loadUnit,
      reps: sets.reps,
      setType: sets.setType,
      rpe: sets.rpe,
      rir: sets.rir,
      restSeconds: sets.restSeconds,
      durationSeconds: sets.durationSeconds,
      distance: sets.distance,
      distanceUnit: sets.distanceUnit,
      heartRateAvg: sets.heartRateAvg,
      heartRateMax: sets.heartRateMax,
      calories: sets.calories,
      side: sets.side,
      tempo: sets.tempo,
      setNotes: sets.notes,
      completed: sets.completed,
    })
    .from(workoutExercises)
    .innerJoin(exercises, eq(workoutExercises.exerciseId, exercises.id))
    .leftJoin(
      exerciseAliases,
      and(
        eq(exerciseAliases.exerciseId, exercises.id),
        eq(exerciseAliases.language, locale),
        eq(exerciseAliases.isPrimary, true)
      )
    )
    .leftJoin(sets, eq(sets.workoutExerciseId, workoutExercises.id))
    .where(eq(workoutExercises.workoutId, workoutId))
    .orderBy(asc(workoutExercises.position), asc(sets.setNumber));

  const exerciseMap = new Map<WorkoutWithSetsView["exercises"][number]["id"], WorkoutWithSetsView["exercises"][number]>();
  for (const row of rows) {
    if (!exerciseMap.has(row.workoutExerciseId)) {
      exerciseMap.set(row.workoutExerciseId, {
        id: row.workoutExerciseId,
        exerciseId: row.exerciseId,
        position: row.position,
        supersetKey: row.supersetKey,
        displayName: row.displayName,
        muscleGroup: row.muscleGroup,
        equipment: row.equipment,
        sets: [],
      });
    }

    if (row.setId !== null && row.load !== null) {
      exerciseMap.get(row.workoutExerciseId)!.sets.push(
        toSetView({
          id: row.setId,
          setNumber: row.setNumber!,
          load: row.load,
          loadUnit: row.loadUnit!,
          reps: row.reps,
          setType: row.setType!,
          rpe: row.rpe,
          rir: row.rir,
          restSeconds: row.restSeconds,
          durationSeconds: row.durationSeconds,
          distance: row.distance,
          distanceUnit: row.distanceUnit ?? "km",
          heartRateAvg: row.heartRateAvg,
          heartRateMax: row.heartRateMax,
          calories: row.calories,
          side: row.side,
          tempo: row.tempo,
          notes: row.setNotes,
          completed: row.completed!,
        })
      );
    }
  }

  return {
    ...workout[0],
    exercises: Array.from(exerciseMap.values()),
  };
}

/** The workout id is resource-scoped against the current session user. */
export async function getWorkoutWithSets(workoutId: string, locale: string) {
  return getWorkoutWithSetsForUser(await requireUserId(), workoutId, locale);
}

export async function getPreviousSetsForExerciseForUser(
  userId: string,
  exerciseId: string,
  excludeWorkoutId?: string
) {
  const recentWorkout = await db
    .select({
      workoutId: workouts.id,
      workoutDate: workouts.date,
    })
    .from(workoutExercises)
    .innerJoin(workouts, eq(workoutExercises.workoutId, workouts.id))
    .innerJoin(sets, eq(sets.workoutExerciseId, workoutExercises.id))
    .where(
      and(
        eq(workouts.userId, userId),
        eq(workoutExercises.exerciseId, exerciseId),
        excludeWorkoutId ? ne(workouts.id, excludeWorkoutId) : undefined,
        eq(sets.completed, true)
      )
    )
    .orderBy(desc(workouts.date), desc(workouts.createdAt))
    .limit(1);

  if (recentWorkout.length === 0) {
    return [];
  }

  const previousSets = await db
    .select({
      weight: sets.load,
      reps: sets.reps,
      setNumber: sets.setNumber,
    })
    .from(sets)
    .innerJoin(workoutExercises, eq(sets.workoutExerciseId, workoutExercises.id))
    .where(
      and(
        eq(workoutExercises.workoutId, recentWorkout[0].workoutId),
        eq(workoutExercises.exerciseId, exerciseId),
        eq(sets.completed, true)
      )
    )
    .orderBy(sets.setNumber);

  return previousSets.map((set) => ({
    weight: Number(set.weight),
    reps: set.reps ?? 0,
    setNumber: set.setNumber,
  }));
}

/** The requested user id is ignored; ownership comes from the session. */
export async function getPreviousSetsForExercise(
  _requestedUserId: string,
  exerciseId: string,
  excludeWorkoutId?: string
) {
  return getPreviousSetsForExerciseForUser(
    await requireUserId(),
    exerciseId,
    excludeWorkoutId
  );
}

export async function createWorkoutForUser(
  userId: string,
  input: { date: string; notes?: string | null }
) {
  const workoutId = nanoid();
  await db.insert(workouts).values({
    id: workoutId,
    userId,
    date: input.date,
    startedAt: `${input.date}T00:00:00.000Z`,
    notes: input.notes || null,
  });
  return workoutId;
}

export async function logSetsForUser(
  userId: string,
  workoutId: string,
  exerciseId: string,
  inputs: LoggedSetInput[],
  activityType: ActivityType
) {
  return db.transaction((tx) => {
    const workout = tx
      .select({ id: workouts.id })
      .from(workouts)
      .where(and(eq(workouts.id, workoutId), eq(workouts.userId, userId)))
      .limit(1)
      .get();

    if (!workout) {
      return { ok: false as const, reason: "workout_not_found" as const };
    }

    const exercise = tx
      .select({ id: exercises.id, exerciseType: exercises.exerciseType })
      .from(exercises)
      .where(
        and(
          eq(exercises.id, exerciseId),
          or(eq(exercises.isCustom, false), eq(exercises.userId, userId))
        )
      )
      .limit(1)
      .get();

    if (!exercise) {
      return { ok: false as const, reason: "exercise_not_found" as const };
    }

    // The client activity type drives shape validation, but it is never an
    // authority. Re-check it against the catalog row before persisting so a
    // forged strength submission cannot bypass cardio/HIIT requirements (or
    // make a strength exercise look like an activity logger).
    if (exercise.exerciseType !== activityType) {
      return { ok: false as const, reason: "activity_type_mismatch" as const };
    }

    let workoutExercise = tx
      .select({ id: workoutExercises.id })
      .from(workoutExercises)
      .where(
        and(
          eq(workoutExercises.workoutId, workoutId),
          eq(workoutExercises.exerciseId, exerciseId)
        )
      )
      .limit(1)
      .get();

    if (!workoutExercise) {
      const nextPosition = tx
        .select({ position: sql<number>`COALESCE(MAX(${workoutExercises.position}), 0) + 1` })
        .from(workoutExercises)
        .where(eq(workoutExercises.workoutId, workoutId))
        .get();
      const workoutExerciseId = nanoid();
      tx.insert(workoutExercises)
        .values({
          id: workoutExerciseId,
          workoutId,
          exerciseId,
          position: nextPosition?.position ?? 1,
        })
        .run();
      workoutExercise = { id: workoutExerciseId };
    }

    const nextSetNumber = tx
      .select({ setNumber: sql<number>`COALESCE(MAX(${sets.setNumber}), 0) + 1` })
      .from(sets)
      .where(eq(sets.workoutExerciseId, workoutExercise.id))
      .get()?.setNumber ?? 1;

    tx.insert(sets)
      .values(
        inputs.map((input, index) => ({
          id: nanoid(),
          workoutExerciseId: workoutExercise!.id,
          setNumber: nextSetNumber + index,
          setType: input.setType ?? "working",
          load: normalizeDecimal(input.load),
          loadUnit: input.loadUnit ?? "kg",
          reps: input.reps ?? null,
          rpe: input.rpe ?? null,
          rir: input.rir ?? null,
          restSeconds: input.restSeconds ?? null,
          durationSeconds: input.durationSeconds ?? null,
          distance: input.distance ? normalizeDecimal(input.distance) : null,
          distanceUnit: input.distanceUnit ?? "km",
          heartRateAvg: input.heartRateAvg ?? null,
          heartRateMax: input.heartRateMax ?? null,
          calories: input.calories ?? null,
          side: input.side ?? null,
          tempo: input.tempo ?? null,
          notes: input.notes ?? null,
          completed: input.completed ?? true,
        }))
      )
      .run();

    return {
      ok: true as const,
      workoutId,
      workoutExerciseId: workoutExercise.id,
    };
  });
}

export async function deleteSetForUser(userId: string, setId: string) {
  return db.transaction((tx) => {
    const ownedSet = tx
      .select({ workoutId: workouts.id })
      .from(sets)
      .innerJoin(workoutExercises, eq(sets.workoutExerciseId, workoutExercises.id))
      .innerJoin(workouts, eq(workoutExercises.workoutId, workouts.id))
      .where(and(eq(sets.id, setId), eq(workouts.userId, userId)))
      .limit(1)
      .get();

    if (!ownedSet) {
      return null;
    }

    const ownedWorkout = tx
      .select({ value: sql<number>`1` })
      .from(workoutExercises)
      .innerJoin(workouts, eq(workoutExercises.workoutId, workouts.id))
      .where(
        and(
          eq(workoutExercises.id, sets.workoutExerciseId),
          eq(workouts.userId, userId)
        )
      );

    const deleted = tx
      .delete(sets)
      .where(and(eq(sets.id, setId), exists(ownedWorkout)))
      .run();

    return deleted.changes === 1 ? ownedSet.workoutId : null;
  });
}
