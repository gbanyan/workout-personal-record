import "server-only";

import { and, asc, eq, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { exercises, exerciseAliases, exerciseMetadata } from "@/lib/db/schema";
import { requireUserId } from "@/lib/auth/session";

export type ExerciseWithDisplay = {
  id: string;
  canonicalName: string;
  muscleGroup: string;
  equipment: string | null;
  exerciseType: string;
  displayName: string;
  isCustom: boolean;
};

function visibleExercisePredicate(userId: string) {
  return or(eq(exercises.isCustom, false), eq(exercises.userId, userId));
}

export async function searchExercisesForUser(
  userId: string,
  query: string,
  locale: string
): Promise<ExerciseWithDisplay[]> {
  const trimmedQuery = query.trim();
  const searchPredicate = trimmedQuery
    ? sql`EXISTS (
        SELECT 1 FROM exercise_aliases matched_alias
        WHERE matched_alias.exercise_id = ${exercises.id}
          AND matched_alias.alias LIKE ${`%${trimmedQuery}%`} COLLATE NOCASE
      )`
    : undefined;

  return db
    .select({
      id: exercises.id,
      canonicalName: exercises.canonicalName,
      muscleGroup: exercises.muscleGroup,
      equipment: exercises.equipment,
      exerciseType: exercises.exerciseType,
      displayName: sql<string>`COALESCE(${exerciseAliases.alias}, ${exercises.canonicalName})`.as(
        "display_name"
      ),
      isCustom: exercises.isCustom,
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
    .where(and(visibleExercisePredicate(userId), searchPredicate))
    .orderBy(asc(exercises.muscleGroup), asc(exerciseAliases.alias), asc(exercises.canonicalName));
}

/** The optional userId argument is retained for existing page callers only. */
export async function searchExercises(
  query: string,
  locale: string,
  _requestedUserId?: string
): Promise<ExerciseWithDisplay[]> {
  return searchExercisesForUser(await requireUserId(), query, locale);
}

export async function getExerciseForUser(userId: string, exerciseId: string) {
  const rows = await db
    .select({
      id: exercises.id,
      canonicalName: exercises.canonicalName,
      muscleGroup: exercises.muscleGroup,
      equipment: exercises.equipment,
      exerciseType: exercises.exerciseType,
      isCustom: exercises.isCustom,
    })
    .from(exercises)
    .where(and(eq(exercises.id, exerciseId), visibleExercisePredicate(userId)))
    .limit(1);

  return rows[0] ?? null;
}

export async function getExerciseMetadataForUser(userId: string, exerciseId: string) {
  const rows = await db
    .select({
      exerciseId: exercises.id,
      canonicalName: exercises.canonicalName,
      muscleGroup: exercises.muscleGroup,
      equipment: exercises.equipment,
      exerciseType: exercises.exerciseType,
      metadata: exerciseMetadata,
    })
    .from(exercises)
    .leftJoin(exerciseMetadata, eq(exerciseMetadata.exerciseId, exercises.id))
    .where(and(eq(exercises.id, exerciseId), visibleExercisePredicate(userId)))
    .limit(1);

  return rows[0] ?? null;
}
