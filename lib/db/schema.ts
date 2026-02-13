import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

// Exercises table - canonical exercise definitions
export const exercises = sqliteTable("exercises", {
  id: text("id").primaryKey(),
  canonicalName: text("canonical_name").notNull().unique(),
  muscleGroup: text("muscle_group").notNull(),
  equipment: text("equipment"),
  isCustom: integer("is_custom", { mode: "boolean" }).notNull().default(false),
  userId: text("user_id"),
  createdAt: text("created_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

// Exercise aliases table - multiple names/languages for same exercise
export const exerciseAliases = sqliteTable(
  "exercise_aliases",
  {
    id: text("id").primaryKey(),
    exerciseId: text("exercise_id")
      .notNull()
      .references(() => exercises.id, { onDelete: "cascade" }),
    alias: text("alias").notNull(),
    language: text("language").notNull(),
    isPrimary: integer("is_primary", { mode: "boolean" })
      .notNull()
      .default(false),
  },
  (table) => ({
    // Unique index to ensure only one primary alias per language per exercise
    uniquePrimaryIdx: index("unique_primary_alias_idx").on(
      table.exerciseId,
      table.language,
      table.isPrimary
    ),
  })
);

// Workouts table - user workout sessions
export const workouts = sqliteTable("workouts", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  date: text("date").notNull(),
  notes: text("notes"),
  createdAt: text("created_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

// Sets table - individual exercise sets within workouts
export const sets = sqliteTable("sets", {
  id: text("id").primaryKey(),
  workoutId: text("workout_id")
    .notNull()
    .references(() => workouts.id, { onDelete: "cascade" }),
  exerciseId: text("exercise_id")
    .notNull()
    .references(() => exercises.id),
  weight: integer("weight").notNull(),
  reps: integer("reps").notNull(),
  setNumber: integer("set_number").notNull(),
  restSeconds: integer("rest_seconds"),
  perceivedEffort: integer("perceived_effort"),
  notes: text("notes"),
  createdAt: text("created_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

// Type exports
export type Exercise = typeof exercises.$inferSelect;
export type InsertExercise = typeof exercises.$inferInsert;

export type ExerciseAlias = typeof exerciseAliases.$inferSelect;
export type InsertExerciseAlias = typeof exerciseAliases.$inferInsert;

export type Workout = typeof workouts.$inferSelect;
export type InsertWorkout = typeof workouts.$inferInsert;

export type Set = typeof sets.$inferSelect;
export type InsertSet = typeof sets.$inferInsert;
