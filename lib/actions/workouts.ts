"use server";

import { db } from "@/lib/db";
import { workouts, sets } from "@/lib/db/schema";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { nanoid } from "nanoid";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

// Schema definitions
const createWorkoutSchema = z.object({
  userId: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"),
  notes: z.string().optional(),
});

const logSetsSchema = z.object({
  workoutId: z.string(),
  exerciseId: z.string(),
  sets: z.array(
    z.object({
      weight: z.coerce.number().nonnegative("Weight must be non-negative"),
      reps: z.coerce.number().int().positive("Reps must be a positive integer"),
    })
  ),
});

const deleteSetSchema = z.object({
  setId: z.string(),
});

/**
 * Create a new workout
 */
export async function createWorkout(prevState: any, formData: FormData) {
  try {
    // Get user session
    const session = await auth.api.getSession({ headers: await headers() });

    if (!session?.user?.id) {
      return { message: "Unauthorized" };
    }

    // Extract and validate data
    const rawData = {
      userId: session.user.id, // Use session userId, not FormData
      date: formData.get("date") as string,
      notes: formData.get("notes") as string | undefined,
    };

    const validationResult = createWorkoutSchema.safeParse(rawData);

    if (!validationResult.success) {
      return {
        errors: validationResult.error.flatten().fieldErrors,
        message: "Validation failed",
      };
    }

    const { userId, date, notes } = validationResult.data;

    // Create workout
    const workoutId = nanoid();
    await db.insert(workouts).values({
      id: workoutId,
      userId,
      date,
      notes: notes || null,
    });

    return { workoutId };
  } catch (error) {
    console.error("Error creating workout:", error);
    return { message: "Failed to create workout" };
  }
}

/**
 * Log sets for an exercise in a workout
 */
export async function logSets(prevState: any, formData: FormData) {
  try {
    // Get user session
    const session = await auth.api.getSession({ headers: await headers() });

    if (!session?.user?.id) {
      return { message: "Unauthorized" };
    }

    // Extract sets from FormData
    const workoutId = formData.get("workoutId") as string;
    const exerciseId = formData.get("exerciseId") as string;

    const setsArray: Array<{ weight: number; reps: number }> = [];
    let index = 0;

    while (formData.has(`sets[${index}].weight`)) {
      const weight = formData.get(`sets[${index}].weight`);
      const reps = formData.get(`sets[${index}].reps`);

      setsArray.push({
        weight: weight as any,
        reps: reps as any,
      });

      index++;
    }

    // Validate
    const validationResult = logSetsSchema.safeParse({
      workoutId,
      exerciseId,
      sets: setsArray,
    });

    if (!validationResult.success) {
      return {
        errors: validationResult.error.flatten().fieldErrors,
        message: "Validation failed",
      };
    }

    const { workoutId: validWorkoutId, exerciseId: validExerciseId, sets: validSets } = validationResult.data;

    // Create set records
    const setRecords = validSets.map((set, index) => ({
      id: nanoid(),
      workoutId: validWorkoutId,
      exerciseId: validExerciseId,
      weight: set.weight,
      reps: set.reps,
      setNumber: index + 1,
    }));

    // Insert all sets
    await db.insert(sets).values(setRecords);

    // Revalidate the workout page
    revalidatePath(`/workouts/${validWorkoutId}`);

    return { success: true };
  } catch (error) {
    console.error("Error logging sets:", error);
    return { message: "Failed to log sets" };
  }
}

/**
 * Delete a set
 */
export async function deleteSet(prevState: any, formData: FormData) {
  try {
    // Get user session
    const session = await auth.api.getSession({ headers: await headers() });

    if (!session?.user?.id) {
      return { message: "Unauthorized" };
    }

    // Extract and validate
    const rawData = {
      setId: formData.get("setId") as string,
    };

    const validationResult = deleteSetSchema.safeParse(rawData);

    if (!validationResult.success) {
      return {
        errors: validationResult.error.flatten().fieldErrors,
        message: "Validation failed",
      };
    }

    const { setId } = validationResult.data;

    // Delete the set
    await db.delete(sets).where(eq(sets.id, setId));

    // Revalidate - we don't know the workoutId here, so revalidate the workouts list
    revalidatePath("/workouts");

    return { success: true };
  } catch (error) {
    console.error("Error deleting set:", error);
    return { message: "Failed to delete set" };
  }
}
