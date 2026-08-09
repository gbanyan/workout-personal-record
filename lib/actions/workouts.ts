"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  createWorkoutForUser,
  deleteSetForUser,
  logSetsForUser,
} from "@/lib/queries/workouts";
import { isAuthError, requireUserId } from "@/lib/auth/session";

const createWorkoutSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"),
  notes: z.string().trim().max(5000).optional(),
});

const decimalInput = z
  .string()
  .trim()
  .regex(/^\d+(?:\.\d+)?$/, "Load must be a non-negative decimal")
  .refine((value) => Number(value) <= 1_000_000, "Load is too large");

const setInputSchema = z.object({
  load: decimalInput,
  loadUnit: z.enum(["kg", "lb", "bodyweight", "none"]).default("kg"),
  reps: z.coerce.number().int().min(0).max(1000).nullable().optional(),
  setType: z
    .enum(["warmup", "working", "drop", "failure", "amrap", "cooldown", "other"])
    .default("working"),
  rpe: z.coerce.number().min(0).max(10).nullable().optional(),
  rir: z.coerce.number().int().min(0).max(20).nullable().optional(),
  restSeconds: z.coerce.number().int().min(0).max(86400).nullable().optional(),
  durationSeconds: z.coerce.number().int().min(0).max(86400).nullable().optional(),
  distance: decimalInput.nullable().optional(),
  side: z.enum(["left", "right", "bilateral"]).nullable().optional(),
  tempo: z.string().trim().max(32).nullable().optional(),
  notes: z.string().trim().max(5000).nullable().optional(),
  completed: z.coerce.boolean().default(true),
});

const logSetsSchema = z.object({
  workoutId: z.string().trim().min(1),
  exerciseId: z.string().trim().min(1),
  sets: z.array(setInputSchema).min(1).max(100),
});

const deleteSetSchema = z.object({
  setId: z.string().trim().min(1),
});

function optionalFormValue(formData: FormData, key: string): string | undefined {
  const value = formData.get(key);
  if (typeof value !== "string" || value.trim() === "") {
    return undefined;
  }
  return value;
}

function optionalNumberFormValue(formData: FormData, key: string): string | undefined {
  return optionalFormValue(formData, key);
}

/** Create a session owned by the authenticated user. */
export async function createWorkout(prevState: unknown, formData: FormData) {
  void prevState;
  try {
    const userId = await requireUserId();
    const validationResult = createWorkoutSchema.safeParse({
      date: formData.get("date"),
      notes: optionalFormValue(formData, "notes"),
    });

    if (!validationResult.success) {
      return {
        errors: validationResult.error.flatten().fieldErrors,
        message: "Validation failed",
      };
    }

    const workoutId = await createWorkoutForUser(userId, validationResult.data);
    return { workoutId };
  } catch (error) {
    if (isAuthError(error)) {
      return { message: "Unauthorized" };
    }
    console.error("Error creating workout:", error);
    return { message: "Failed to create workout" };
  }
}

/**
 * Log sets only after proving both the workout owner and exercise visibility.
 * The hidden workoutId/exerciseId fields are identifiers, never ownership.
 */
export async function logSets(prevState: unknown, formData: FormData) {
  void prevState;
  try {
    const userId = await requireUserId();
    const rawSets: Array<Record<string, unknown>> = [];

    for (let index = 0; index < 100; index += 1) {
      const load = formData.get(`sets[${index}].load`) ?? formData.get(`sets[${index}].weight`);
      if (load === null) {
        break;
      }

      rawSets.push({
        load,
        loadUnit: optionalFormValue(formData, `sets[${index}].loadUnit`) ?? "kg",
        reps: optionalNumberFormValue(formData, `sets[${index}].reps`) ?? null,
        setType: optionalFormValue(formData, `sets[${index}].setType`) ?? "working",
        rpe: optionalNumberFormValue(formData, `sets[${index}].rpe`) ?? null,
        rir: optionalNumberFormValue(formData, `sets[${index}].rir`) ?? null,
        restSeconds: optionalNumberFormValue(formData, `sets[${index}].restSeconds`) ?? null,
        durationSeconds:
          optionalNumberFormValue(formData, `sets[${index}].durationSeconds`) ?? null,
        distance: optionalFormValue(formData, `sets[${index}].distance`) ?? null,
        side: optionalFormValue(formData, `sets[${index}].side`) ?? null,
        tempo: optionalFormValue(formData, `sets[${index}].tempo`) ?? null,
        notes: optionalFormValue(formData, `sets[${index}].notes`) ?? null,
        completed: optionalFormValue(formData, `sets[${index}].completed`) !== "false",
      });
    }

    const validationResult = logSetsSchema.safeParse({
      workoutId: formData.get("workoutId"),
      exerciseId: formData.get("exerciseId"),
      sets: rawSets,
    });

    if (!validationResult.success) {
      return {
        errors: validationResult.error.flatten().fieldErrors,
        message: "Validation failed",
      };
    }

    const result = await logSetsForUser(
      userId,
      validationResult.data.workoutId,
      validationResult.data.exerciseId,
      validationResult.data.sets
    );

    if (!result.ok) {
      return { message: "Workout or exercise not found" };
    }

    revalidatePath(`/workouts/${result.workoutId}`);
    return { success: true };
  } catch (error) {
    if (isAuthError(error)) {
      return { message: "Unauthorized" };
    }
    console.error("Error logging sets:", error);
    return { message: "Failed to log sets" };
  }
}

/** Delete only a set belonging to a workout owned by the current user. */
export async function deleteSet(prevState: unknown, formData: FormData) {
  void prevState;
  try {
    const userId = await requireUserId();
    const validationResult = deleteSetSchema.safeParse({
      setId: formData.get("setId"),
    });

    if (!validationResult.success) {
      return {
        errors: validationResult.error.flatten().fieldErrors,
        message: "Validation failed",
      };
    }

    const workoutId = await deleteSetForUser(userId, validationResult.data.setId);
    if (!workoutId) {
      return { message: "Set not found" };
    }

    revalidatePath(`/workouts/${workoutId}`);
    revalidatePath("/workouts");
    return { success: true };
  } catch (error) {
    if (isAuthError(error)) {
      return { message: "Unauthorized" };
    }
    console.error("Error deleting set:", error);
    return { message: "Failed to delete set" };
  }
}
