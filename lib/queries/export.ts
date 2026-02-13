"use server";
import { db } from "@/lib/db";
import { workouts, sets, exercises, exerciseAliases } from "@/lib/db/schema";
import { eq, and, desc, sql } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

/**
 * Get all workout data for export as CSV
 * Returns flat array of all sets with exercise info
 */
export async function getWorkoutExportData() {
  // Authenticate user
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user?.id) {
    return [];
  }

  // Query all sets with workout and exercise information
  const exportData = await db
    .select({
      date: workouts.date,
      workoutNotes: workouts.notes,
      exerciseName: sql<string>`COALESCE(${exerciseAliases.alias}, ${exercises.canonicalName})`.as(
        "exercise_name"
      ),
      muscleGroup: exercises.muscleGroup,
      equipment: exercises.equipment,
      setNumber: sets.setNumber,
      weight: sets.weight,
      reps: sets.reps,
    })
    .from(sets)
    .innerJoin(workouts, eq(sets.workoutId, workouts.id))
    .innerJoin(exercises, eq(sets.exerciseId, exercises.id))
    .leftJoin(
      exerciseAliases,
      and(
        eq(exerciseAliases.exerciseId, exercises.id),
        eq(exerciseAliases.language, "en"),
        eq(exerciseAliases.isPrimary, true)
      )
    )
    .where(eq(workouts.userId, session.user.id))
    .orderBy(desc(workouts.date), sets.setNumber);

  return exportData;
}
