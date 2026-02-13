import "server-only";
import { db } from "@/lib/db";
import { exercises, exerciseAliases } from "@/lib/db/schema";
import { eq, and, sql, or } from "drizzle-orm";

export type ExerciseWithDisplay = {
  id: string;
  canonicalName: string;
  muscleGroup: string;
  equipment: string | null;
  displayName: string;
};

/**
 * Search exercises by query string with locale-specific display names
 *
 * @param query - Search query (empty string for browse mode)
 * @param locale - User's locale for display name (en or zh-TW)
 * @param userId - Optional user ID to include custom exercises
 * @returns Array of exercises with locale-specific display names
 *
 * Behavior:
 * - Empty query: returns all non-custom exercises (and user's custom exercises if userId provided) ordered by muscle group
 * - Non-empty query: searches across all aliases (case-insensitive) and returns deduplicated results
 * - Display name is always the primary alias in the user's locale
 */
export async function searchExercises(
  query: string,
  locale: string,
  userId?: string
): Promise<ExerciseWithDisplay[]> {
  if (!query || query.trim() === "") {
    // Browse mode: return all exercises with primary locale alias
    const results = await db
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
        and(
          eq(exerciseAliases.exerciseId, exercises.id),
          eq(exerciseAliases.language, locale),
          eq(exerciseAliases.isPrimary, true)
        )
      )
      .where(
        or(
          eq(exercises.isCustom, false),
          userId ? eq(exercises.userId, userId) : undefined
        )
      )
      .orderBy(exercises.muscleGroup, exerciseAliases.alias);

    return results;
  }

  // Search mode: find exercises matching query across all aliases
  // Use subquery to find matching exercise IDs, then join with primary alias for display
  const searchPattern = `%${query.trim()}%`;

  const results = await db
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
      and(
        eq(exerciseAliases.exerciseId, exercises.id),
        eq(exerciseAliases.language, locale),
        eq(exerciseAliases.isPrimary, true)
      )
    )
    .where(
      and(
        or(
          eq(exercises.isCustom, false),
          userId ? eq(exercises.userId, userId) : undefined
        ),
        // Subquery: exercise ID must be in the set of IDs with matching aliases
        sql`${exercises.id} IN (
          SELECT DISTINCT ${exerciseAliases.exerciseId}
          FROM ${exerciseAliases}
          WHERE ${exerciseAliases.alias} LIKE ${searchPattern} COLLATE NOCASE
        )`
      )
    )
    .orderBy(exercises.muscleGroup, exerciseAliases.alias);

  return results;
}
