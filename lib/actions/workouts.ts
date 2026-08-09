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

export const distanceUnitSchema = z.enum(["km", "mi", "m", "yd"]);
const activityTypeSchema = z.enum(["strength", "cardio", "hiit"]);
const activitySetTypeSchema = z.enum([
  "warmup",
  "working",
  "drop",
  "failure",
  "amrap",
  "cooldown",
  "other",
  "interval",
  "recovery",
]);
const heartRateSchema = z.coerce.number().int().min(30).max(250).nullable().optional();

export const setInputSchema = z.object({
  load: decimalInput.default("0"),
  loadUnit: z.enum(["kg", "lb", "bodyweight", "none"]).default("kg"),
  reps: z.coerce.number().int().min(0).max(1000).nullable().optional(),
  setType: activitySetTypeSchema.default("working"),
  rpe: z.coerce.number().min(0).max(10).nullable().optional(),
  rir: z.coerce.number().int().min(0).max(20).nullable().optional(),
  restSeconds: z.coerce.number().int().min(0).max(86400).nullable().optional(),
  durationSeconds: z.coerce.number().int().min(0).max(86400).nullable().optional(),
  distance: decimalInput.nullable().optional(),
  distanceUnit: distanceUnitSchema.nullable().optional(),
  heartRateAvg: heartRateSchema,
  heartRateMax: heartRateSchema,
  calories: z.coerce.number().int().min(0).max(100_000).nullable().optional(),
  side: z.enum(["left", "right", "bilateral"]).nullable().optional(),
  tempo: z.string().trim().max(32).nullable().optional(),
  notes: z.string().trim().max(5000).nullable().optional(),
  completed: z.coerce.boolean().default(true),
});

export const logSetsSchema = z
  .object({
    activityType: activityTypeSchema.default("strength"),
    workoutId: z.string().trim().min(1),
    exerciseId: z.string().trim().min(1),
    sets: z.array(setInputSchema).min(1).max(100),
  })
  .superRefine((value, context) => {
    value.sets.forEach((set, index) => {
      const hasDistance = set.distance !== null && set.distance !== undefined;
      const hasDuration =
        set.durationSeconds !== null && set.durationSeconds !== undefined;

      if (hasDistance && !set.distanceUnit) {
        context.addIssue({
          code: "custom",
          path: ["sets", index, "distanceUnit"],
          message: "Distance unit is required when distance is provided",
        });
      }

      if (
        value.activityType !== "strength" &&
        hasDistance &&
        Number(set.distance) <= 0
      ) {
        context.addIssue({
          code: "custom",
          path: ["sets", index, "distance"],
          message: "Distance must be greater than zero",
        });
      }

      if (
        value.activityType !== "strength" &&
        hasDuration &&
        (set.durationSeconds ?? 0) <= 0
      ) {
        context.addIssue({
          code: "custom",
          path: ["sets", index, "durationSeconds"],
          message: "Duration must be greater than zero",
        });
      }

      if (
        set.heartRateAvg !== null &&
        set.heartRateAvg !== undefined &&
        set.heartRateMax !== null &&
        set.heartRateMax !== undefined &&
        set.heartRateMax < set.heartRateAvg
      ) {
        context.addIssue({
          code: "custom",
          path: ["sets", index, "heartRateMax"],
          message: "Maximum heart rate must be at least the average heart rate",
        });
      }

      if (value.activityType !== "strength") {
        const hasPositiveDuration = (set.durationSeconds ?? 0) > 0;
        const hasPositiveDistance = Number(set.distance ?? 0) > 0;
        if (!hasPositiveDuration && !hasPositiveDistance) {
          context.addIssue({
            code: "custom",
            path: ["sets", index, "durationSeconds"],
            message: "Add a positive duration or distance",
          });
        }
      }
    });
  });

export type ActivitySetInput = z.infer<typeof setInputSchema>;
export type LogSetsInput = z.infer<typeof logSetsSchema>;

export type LogSetsActionResult =
  | { success: true }
  | {
      errors: Record<string, string[] | undefined>;
      message: "Validation failed";
    }
  | { message: string };

export async function parseLogSetsInput(input: unknown) {
  return logSetsSchema.safeParse(input);
}

/**
 * The current query adapter predates the foundation activity columns. Keep
 * this boundary explicit: duration/distance use existing columns, while the
 * foundation-owned unit, heart-rate, calories, and interval types are held in
 * the action contract until its persistence input is extended.
 */
function toCurrentPersistenceInput(input: ActivitySetInput) {
  return {
    load: input.load,
    loadUnit: input.loadUnit,
    reps: input.reps,
    setType: input.setType,
    rpe: input.rpe,
    rir: input.rir,
    restSeconds: input.restSeconds,
    durationSeconds: input.durationSeconds,
    distance: input.distance,
    distanceUnit: input.distanceUnit ?? "km",
    heartRateAvg: input.heartRateAvg,
    heartRateMax: input.heartRateMax,
    calories: input.calories,
    side: input.side,
    tempo: input.tempo,
    notes: input.notes,
    completed: input.completed,
  };
}

const logSetsFormFields = [
  "load",
  "weight",
  "durationSeconds",
  "distance",
  "distanceUnit",
  "setType",
  "heartRateAvg",
  "heartRateMax",
  "calories",
];

function hasSetFormValue(formData: FormData, index: number): boolean {
  return logSetsFormFields.some((field) => formData.has(`sets[${index}].${field}`));
}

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
      if (load === null && !hasSetFormValue(formData, index)) {
        break;
      }

      rawSets.push({
        // Cardio/HIIT deliberately use the existing lossless load column as a
        // zero placeholder until the foundation persistence fields land.
        load: load ?? "0",
        loadUnit:
          optionalFormValue(formData, `sets[${index}].loadUnit`) ??
          (formData.get("activityType") === "strength" ? "kg" : "none"),
        reps: optionalNumberFormValue(formData, `sets[${index}].reps`) ?? null,
        setType: optionalFormValue(formData, `sets[${index}].setType`) ?? "working",
        rpe: optionalNumberFormValue(formData, `sets[${index}].rpe`) ?? null,
        rir: optionalNumberFormValue(formData, `sets[${index}].rir`) ?? null,
        restSeconds: optionalNumberFormValue(formData, `sets[${index}].restSeconds`) ?? null,
        durationSeconds:
          optionalNumberFormValue(formData, `sets[${index}].durationSeconds`) ?? null,
        distance: optionalFormValue(formData, `sets[${index}].distance`) ?? null,
        distanceUnit: optionalFormValue(formData, `sets[${index}].distanceUnit`) ?? null,
        heartRateAvg:
          optionalNumberFormValue(formData, `sets[${index}].heartRateAvg`) ?? null,
        heartRateMax:
          optionalNumberFormValue(formData, `sets[${index}].heartRateMax`) ?? null,
        calories: optionalNumberFormValue(formData, `sets[${index}].calories`) ?? null,
        side: optionalFormValue(formData, `sets[${index}].side`) ?? null,
        tempo: optionalFormValue(formData, `sets[${index}].tempo`) ?? null,
        notes: optionalFormValue(formData, `sets[${index}].notes`) ?? null,
        completed: optionalFormValue(formData, `sets[${index}].completed`) !== "false",
      });
    }

    const validationResult = logSetsSchema.safeParse({
      activityType: formData.get("activityType") ?? "strength",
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
      validationResult.data.sets.map(toCurrentPersistenceInput),
      validationResult.data.activityType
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
