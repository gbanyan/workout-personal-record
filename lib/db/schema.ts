import {
  sqliteTable,
  text,
  integer,
  real,
  index,
  unique,
  uniqueIndex,
  check,
} from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

// ============================================================
// Better Auth tables
// ============================================================

export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  emailVerified: integer("emailVerified", { mode: "boolean" }).notNull().default(false),
  name: text("name"),
  image: text("image"),
  createdAt: integer("createdAt", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).notNull(),
});

export const session = sqliteTable("session", {
  id: text("id").primaryKey(),
  userId: text("userId").notNull().references(() => user.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  expiresAt: integer("expiresAt", { mode: "timestamp" }).notNull(),
  ipAddress: text("ipAddress"),
  userAgent: text("userAgent"),
  createdAt: integer("createdAt", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).notNull(),
}, (table) => ({
  userIdIdx: index("session_user_id_idx").on(table.userId),
}));

export const account = sqliteTable("account", {
  id: text("id").primaryKey(),
  userId: text("userId").notNull().references(() => user.id, { onDelete: "cascade" }),
  accountId: text("accountId").notNull(),
  providerId: text("providerId").notNull(),
  accessToken: text("accessToken"),
  refreshToken: text("refreshToken"),
  idToken: text("idToken"),
  expiresAt: integer("expiresAt", { mode: "timestamp" }),
  password: text("password"),
  createdAt: integer("createdAt", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).notNull(),
}, (table) => ({
  userIdIdx: index("account_user_id_idx").on(table.userId),
}));

export const verification = sqliteTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: integer("expiresAt").notNull(),
  createdAt: integer("createdAt"),
  updatedAt: integer("updatedAt"),
});

// ============================================================
// Exercise library
// ============================================================

export const exercises = sqliteTable(
  "exercises",
  {
    id: text("id").primaryKey(),
    canonicalName: text("canonical_name").notNull(),
    muscleGroup: text("muscle_group").notNull(),
    equipment: text("equipment"),
    exerciseType: text("exercise_type").notNull().default("strength"),
    isCustom: integer("is_custom", { mode: "boolean" }).notNull().default(false),
    userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => ({
    userExerciseUnique: unique("exercises_user_canonical_unique").on(
      table.userId,
      table.canonicalName
    ),
    userIdIdx: index("exercises_user_id_idx").on(table.userId),
    customOwnerCheck: check(
      "exercises_custom_owner_check",
      sql`(${table.isCustom} = 0 AND ${table.userId} IS NULL) OR (${table.isCustom} = 1 AND ${table.userId} IS NOT NULL)`
    ),
    exerciseTypeCheck: check(
      "exercises_exercise_type_check",
      sql`${table.exerciseType} IN ('strength', 'cardio', 'hiit')`
    ),
  })
);

export const exerciseAliases = sqliteTable(
  "exercise_aliases",
  {
    id: text("id").primaryKey(),
    exerciseId: text("exercise_id")
      .notNull()
      .references(() => exercises.id, { onDelete: "cascade" }),
    alias: text("alias").notNull(),
    language: text("language").notNull(),
    isPrimary: integer("is_primary", { mode: "boolean" }).notNull().default(false),
  },
  (table) => ({
    aliasUnique: uniqueIndex("exercise_alias_unique").on(
      table.exerciseId,
      table.language,
      table.alias
    ),
    primaryAliasIdx: index("exercise_primary_alias_idx").on(
      table.exerciseId,
      table.language,
      table.isPrimary
    ),
    exerciseIdIdx: index("exercise_aliases_exercise_id_idx").on(table.exerciseId),
  })
);

/**
 * Optional, structured metadata is kept separate from the canonical exercise
 * row. Array-like values are JSON text so adding a new localized or curated
 * field does not require changing the logging tables.
 */
export const exerciseMetadata = sqliteTable(
  "exercise_metadata",
  {
    exerciseId: text("exercise_id")
      .primaryKey()
      .references(() => exercises.id, { onDelete: "cascade" }),
    instructions: text("instructions"),
    cues: text("cues"),
    precautions: text("precautions"),
    alternatives: text("alternatives"),
    difficulty: text("difficulty"),
    movementPattern: text("movement_pattern"),
    primaryMuscles: text("primary_muscles"),
    secondaryMuscles: text("secondary_muscles"),
    sourceUrl: text("source_url").notNull(),
    sourceRevision: text("source_revision").notNull(),
    license: text("license").notNull(),
    attribution: text("attribution").notNull(),
    updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => ({
    sourceRevisionIdx: index("exercise_metadata_source_revision_idx").on(
      table.sourceRevision
    ),
  })
);

// ============================================================
// Workout domain: session -> ordered exercise -> set
// ============================================================

export const workouts = sqliteTable(
  "workouts",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    date: text("date").notNull(),
    startedAt: text("started_at"),
    completedAt: text("completed_at"),
    timezone: text("timezone"),
    bodyWeight: text("body_weight"),
    notes: text("notes"),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => ({
    userDateIdx: index("workouts_user_date_idx").on(table.userId, table.date),
  })
);

export const workoutExercises = sqliteTable(
  "workout_exercises",
  {
    id: text("id").primaryKey(),
    workoutId: text("workout_id")
      .notNull()
      .references(() => workouts.id, { onDelete: "cascade" }),
    exerciseId: text("exercise_id")
      .notNull()
      .references(() => exercises.id),
    position: integer("position").notNull(),
    supersetKey: text("superset_key"),
    notes: text("notes"),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => ({
    workoutPositionUnique: unique("workout_exercises_workout_position_unique").on(
      table.workoutId,
      table.position
    ),
    workoutExerciseUnique: unique("workout_exercises_workout_exercise_identity").on(
      table.workoutId,
      table.exerciseId
    ),
    workoutIdIdx: index("workout_exercises_workout_id_idx").on(table.workoutId),
    exerciseIdIdx: index("workout_exercises_exercise_id_idx").on(table.exerciseId),
  })
);

export const sets = sqliteTable(
  "sets",
  {
    id: text("id").primaryKey(),
    workoutExerciseId: text("workout_exercise_id")
      .notNull()
      .references(() => workoutExercises.id, { onDelete: "cascade" }),
    setNumber: integer("set_number").notNull(),
    setType: text("set_type").notNull().default("working"),
    /** Decimal values are stored as canonical strings for lossless export. */
    load: text("load").notNull(),
    loadUnit: text("load_unit").notNull().default("kg"),
    reps: integer("reps"),
    rpe: real("rpe"),
    rir: integer("rir"),
    restSeconds: integer("rest_seconds"),
    durationSeconds: integer("duration_seconds"),
    distance: text("distance"),
    distanceUnit: text("distance_unit").notNull().default("km"),
    heartRateAvg: integer("heart_rate_avg"),
    heartRateMax: integer("heart_rate_max"),
    calories: integer("calories"),
    side: text("side"),
    tempo: text("tempo"),
    notes: text("notes"),
    completed: integer("completed", { mode: "boolean" }).notNull().default(true),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => ({
    exerciseSetNumberUnique: unique("sets_workout_exercise_set_number_unique").on(
      table.workoutExerciseId,
      table.setNumber
    ),
    workoutExerciseIdIdx: index("sets_workout_exercise_id_idx").on(
      table.workoutExerciseId
    ),
    setNumberCheck: check(
      "sets_set_number_check",
      sql`${table.setNumber} >= 1`
    ),
    loadCheck: check(
      "sets_load_check",
      sql`${table.load} <> '' AND ${table.load} NOT GLOB '*[^0-9.]*' AND ${table.load} NOT LIKE '%.%.%' AND CAST(${table.load} AS REAL) >= 0`
    ),
    setTypeCheck: check(
      "sets_set_type_check",
      sql`${table.setType} IN ('warmup', 'working', 'drop', 'failure', 'amrap', 'cooldown', 'other', 'interval', 'recovery')`
    ),
    loadUnitCheck: check(
      "sets_load_unit_check",
      sql`${table.loadUnit} IN ('kg', 'lb', 'bodyweight', 'none')`
    ),
    repsCheck: check(
      "sets_reps_check",
      sql`${table.reps} IS NULL OR (${table.reps} >= 0 AND ${table.reps} <= 1000)`
    ),
    rpeCheck: check(
      "sets_rpe_check",
      sql`${table.rpe} IS NULL OR (${table.rpe} >= 0 AND ${table.rpe} <= 10)`
    ),
    rirCheck: check(
      "sets_rir_check",
      sql`${table.rir} IS NULL OR (${table.rir} >= 0 AND ${table.rir} <= 20)`
    ),
    restCheck: check(
      "sets_rest_check",
      sql`${table.restSeconds} IS NULL OR (${table.restSeconds} >= 0 AND ${table.restSeconds} <= 86400)`
    ),
    durationCheck: check(
      "sets_duration_check",
      sql`${table.durationSeconds} IS NULL OR (${table.durationSeconds} >= 0 AND ${table.durationSeconds} <= 86400)`
    ),
    sideCheck: check(
      "sets_side_check",
      sql`${table.side} IS NULL OR ${table.side} IN ('left', 'right', 'bilateral')`
    ),
    distanceCheck: check(
      "sets_distance_check",
      sql`${table.distance} IS NULL OR (${table.distance} <> '' AND ${table.distance} NOT GLOB '*[^0-9.]*' AND ${table.distance} NOT LIKE '%.%.%' AND CAST(${table.distance} AS REAL) >= 0)`
    ),
    distanceUnitCheck: check(
      "sets_distance_unit_check",
      sql`${table.distanceUnit} IN ('km', 'mi', 'm', 'yd')`
    ),
    heartRateCheck: check(
      "sets_heart_rate_check",
      sql`(${table.heartRateAvg} IS NULL OR (${table.heartRateAvg} >= 30 AND ${table.heartRateAvg} <= 250)) AND (${table.heartRateMax} IS NULL OR (${table.heartRateMax} >= 30 AND ${table.heartRateMax} <= 250)) AND (${table.heartRateAvg} IS NULL OR ${table.heartRateMax} IS NULL OR ${table.heartRateMax} >= ${table.heartRateAvg})`
    ),
    caloriesCheck: check(
      "sets_calories_check",
      sql`${table.calories} IS NULL OR ${table.calories} >= 0`
    ),
    completedCheck: check(
      "sets_completed_check",
      sql`${table.completed} IN (0, 1)`
    ),
  })
);

// Type exports
export type Exercise = typeof exercises.$inferSelect;
export type InsertExercise = typeof exercises.$inferInsert;
export type ExerciseAlias = typeof exerciseAliases.$inferSelect;
export type InsertExerciseAlias = typeof exerciseAliases.$inferInsert;
export type ExerciseMetadata = typeof exerciseMetadata.$inferSelect;
export type InsertExerciseMetadata = typeof exerciseMetadata.$inferInsert;
export type Workout = typeof workouts.$inferSelect;
export type InsertWorkout = typeof workouts.$inferInsert;
export type WorkoutExercise = typeof workoutExercises.$inferSelect;
export type InsertWorkoutExercise = typeof workoutExercises.$inferInsert;
export type Set = typeof sets.$inferSelect;
export type InsertSet = typeof sets.$inferInsert;
