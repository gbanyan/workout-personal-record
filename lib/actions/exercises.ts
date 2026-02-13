"use server";

import { db } from "@/lib/db";
import { exercises, exerciseAliases } from "@/lib/db/schema";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { randomUUID } from "crypto";

// Schema definitions
const createCustomExerciseSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100, "Name must be 100 characters or less"),
  muscleGroup: z.enum(["chest", "back", "shoulders", "arms", "legs", "core"], {
    message: "Invalid muscle group",
  }),
  equipment: z.enum(["barbell", "dumbbell", "cable", "machine", "bodyweight"]).nullable().optional(),
});

/**
 * Create a custom exercise
 */
export async function createCustomExercise(prevState: any, formData: FormData) {
  try {
    // Get user session
    const session = await auth.api.getSession({ headers: await headers() });

    if (!session?.user?.id) {
      return { message: "Unauthorized" };
    }

    // Extract and validate data
    const rawData = {
      name: formData.get("name") as string,
      muscleGroup: formData.get("muscleGroup") as string,
      equipment: formData.get("equipment") as string | null,
    };

    // Convert empty string equipment to null
    if (rawData.equipment === "" || rawData.equipment === "none") {
      rawData.equipment = null;
    }

    const validationResult = createCustomExerciseSchema.safeParse(rawData);

    if (!validationResult.success) {
      return {
        errors: validationResult.error.flatten().fieldErrors,
        message: "validationFailed",
      };
    }

    const { name, muscleGroup, equipment } = validationResult.data;

    // Generate canonical name by slugifying
    const canonicalName = name
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "");

    // Generate exercise ID
    const exerciseId = `ex_custom_${randomUUID()}`;

    // Insert exercise and aliases
    try {
      // Insert exercise
      await db.insert(exercises).values({
        id: exerciseId,
        canonicalName,
        muscleGroup,
        equipment: equipment || null,
        isCustom: true,
        userId: session.user.id,
      });

      // Insert primary aliases for both locales (custom exercises use same name for both)
      await db.insert(exerciseAliases).values([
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
      ]);

      // Revalidate exercises page
      revalidatePath("/exercises");

      return { success: true, exerciseId };
    } catch (error: any) {
      // Check for unique constraint violation
      if (error?.code === "SQLITE_CONSTRAINT_UNIQUE" || error?.message?.includes("UNIQUE")) {
        return { message: "exerciseExists" };
      }
      throw error;
    }
  } catch (error) {
    console.error("Error creating custom exercise:", error);
    return { message: "Failed to create custom exercise" };
  }
}
