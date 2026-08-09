"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { exercises, exerciseAliases } from "@/lib/db/schema";
import { isAuthError, requireUserId } from "@/lib/auth/session";
import { normalizeExerciseSlug } from "@/lib/db/exercise-normalize";

const createCustomExerciseSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100, "Name must be 100 characters or less"),
  muscleGroup: z.enum(["chest", "back", "shoulders", "arms", "legs", "core"], {
    message: "Invalid muscle group",
  }),
  equipment: z
    .enum(["barbell", "dumbbell", "cable", "machine", "bodyweight"])
    .nullable()
    .optional(),
});

/** Create an exercise visible only to the authenticated owner. */
export async function createCustomExercise(prevState: unknown, formData: FormData) {
  void prevState;
  try {
    const userId = await requireUserId();
    const rawEquipment = formData.get("equipment");
    const validationResult = createCustomExerciseSchema.safeParse({
      name: formData.get("name"),
      muscleGroup: formData.get("muscleGroup"),
      equipment:
        typeof rawEquipment !== "string" || rawEquipment === "" || rawEquipment === "none"
          ? null
          : rawEquipment,
    });

    if (!validationResult.success) {
      return {
        errors: validationResult.error.flatten().fieldErrors,
        message: "validationFailed",
      };
    }

    const { name, muscleGroup, equipment } = validationResult.data;
    const exerciseId = `ex_custom_${randomUUID()}`;
    const canonicalName = normalizeExerciseSlug(name);

    db.transaction((tx) => {
      tx.insert(exercises)
        .values({
          id: exerciseId,
          canonicalName,
          muscleGroup,
          equipment: equipment ?? null,
          isCustom: true,
          userId,
        })
        .run();

      tx.insert(exerciseAliases)
        .values([
          {
            id: randomUUID(),
            exerciseId,
            alias: name,
            language: "en",
            isPrimary: true,
          },
          {
            id: randomUUID(),
            exerciseId,
            alias: name,
            language: "zh-TW",
            isPrimary: true,
          },
        ])
        .run();
    });

    revalidatePath("/exercises");
    return { success: true, exerciseId };
  } catch (error: any) {
    if (isAuthError(error)) {
      return { message: "Unauthorized" };
    }
    if (error?.code === "SQLITE_CONSTRAINT_UNIQUE" || error?.message?.includes("UNIQUE")) {
      return { message: "exerciseExists" };
    }
    console.error("Error creating custom exercise:", error);
    return { message: "Failed to create custom exercise" };
  }
}
