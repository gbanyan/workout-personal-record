import "server-only";

import { and, asc, desc, eq, sql } from "drizzle-orm";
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

export const WORKOUT_EXPORT_JSON_CONTENT_TYPE = "application/json;charset=utf-8";
export const WORKOUT_EXPORT_CSV_CONTENT_TYPE = "text/csv;charset=utf-8";

export type WorkoutExportRow = {
  workoutId: string;
  date: string;
  startedAt: string | null;
  completedAt: string | null;
  timezone: string | null;
  bodyWeight: string | null;
  workoutNotes: string | null;
  workoutExerciseId: string;
  exercisePosition: number;
  supersetKey: string | null;
  exerciseId: string;
  exerciseName: string;
  exerciseCanonicalName: string;
  muscleGroup: string;
  equipment: string | null;
  instructions: string | null;
  cues: string | null;
  precautions: string | null;
  alternatives: string | null;
  difficulty: string | null;
  movementPattern: string | null;
  primaryMuscles: string | null;
  secondaryMuscles: string | null;
  sourceUrl: string | null;
  sourceRevision: string | null;
  license: string | null;
  attribution: string | null;
  setId: string;
  setNumber: number;
  setType: string;
  load: string;
  /** Compatibility/display value; lossless round-trip uses load + loadUnit. */
  weight: number;
  loadUnit: string;
  reps: number | null;
  rpe: number | null;
  rir: number | null;
  restSeconds: number | null;
  durationSeconds: number | null;
  distance: string | null;
  side: string | null;
  tempo: string | null;
  setNotes: string | null;
  completed: boolean;
  setCreatedAt: string;
};

export async function getWorkoutExportDataForUser(userId: string): Promise<WorkoutExportRow[]> {
  const rows = await db
    .select({
      workoutId: workouts.id,
      date: workouts.date,
      startedAt: workouts.startedAt,
      completedAt: workouts.completedAt,
      timezone: workouts.timezone,
      bodyWeight: workouts.bodyWeight,
      workoutNotes: workouts.notes,
      workoutExerciseId: workoutExercises.id,
      exercisePosition: workoutExercises.position,
      supersetKey: workoutExercises.supersetKey,
      exerciseId: exercises.id,
      exerciseName: sql<string>`COALESCE(${exerciseAliases.alias}, ${exercises.canonicalName})`.as(
        "exercise_name"
      ),
      exerciseCanonicalName: exercises.canonicalName,
      muscleGroup: exercises.muscleGroup,
      equipment: exercises.equipment,
      instructions: exerciseMetadata.instructions,
      cues: exerciseMetadata.cues,
      precautions: exerciseMetadata.precautions,
      alternatives: exerciseMetadata.alternatives,
      difficulty: exerciseMetadata.difficulty,
      movementPattern: exerciseMetadata.movementPattern,
      primaryMuscles: exerciseMetadata.primaryMuscles,
      secondaryMuscles: exerciseMetadata.secondaryMuscles,
      sourceUrl: exerciseMetadata.sourceUrl,
      sourceRevision: exerciseMetadata.sourceRevision,
      license: exerciseMetadata.license,
      attribution: exerciseMetadata.attribution,
      setId: sets.id,
      setNumber: sets.setNumber,
      setType: sets.setType,
      load: sets.load,
      loadUnit: sets.loadUnit,
      reps: sets.reps,
      rpe: sets.rpe,
      rir: sets.rir,
      restSeconds: sets.restSeconds,
      durationSeconds: sets.durationSeconds,
      distance: sets.distance,
      side: sets.side,
      tempo: sets.tempo,
      setNotes: sets.notes,
      completed: sets.completed,
      setCreatedAt: sets.createdAt,
    })
    .from(sets)
    .innerJoin(workoutExercises, eq(sets.workoutExerciseId, workoutExercises.id))
    .innerJoin(workouts, eq(workoutExercises.workoutId, workouts.id))
    .innerJoin(exercises, eq(workoutExercises.exerciseId, exercises.id))
    .leftJoin(
      exerciseAliases,
      and(
        eq(exerciseAliases.exerciseId, exercises.id),
        eq(exerciseAliases.language, "en"),
        eq(exerciseAliases.isPrimary, true)
      )
    )
    .leftJoin(exerciseMetadata, eq(exerciseMetadata.exerciseId, exercises.id))
    .where(eq(workouts.userId, userId))
    .orderBy(desc(workouts.date), asc(workoutExercises.position), asc(sets.setNumber));

  return rows.map((row) => ({
    ...row,
    weight: Number(row.load),
  }));
}

export async function getWorkoutExportData(): Promise<WorkoutExportRow[]> {
  return getWorkoutExportDataForUser(await requireUserId());
}

/** Stable JSON envelope so future fields can be added without changing import detection. */
export function serializeWorkoutExportJson(rows: WorkoutExportRow[]): string {
  return JSON.stringify({ version: 1, rows });
}

export async function getWorkoutExportJson(): Promise<string> {
  return serializeWorkoutExportJson(await getWorkoutExportData());
}

function csvCell(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** RFC 4180-compatible serializer for server-side downloads/import tests. */
export function serializeWorkoutExportCsv(rows: WorkoutExportRow[]): string {
  if (rows.length === 0) {
    return "";
  }

  const headers = Object.keys(rows[0]) as Array<keyof WorkoutExportRow>;
  return [
    headers.map(csvCell).join(","),
    ...rows.map((row) => headers.map((header) => csvCell(row[header])).join(",")),
  ].join("\r\n");
}

export async function getWorkoutExportCsv(): Promise<string> {
  return serializeWorkoutExportCsv(await getWorkoutExportData());
}
