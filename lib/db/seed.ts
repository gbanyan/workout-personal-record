// Seed script for exercise database
// Run with: npm run db:seed

import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { migrateDatabase } from "./migrations";
import {
  buildExerciseGuide,
  serializeGuideList,
  serializeGuideText,
} from "../exercises/guides";

// Create a standalone database connection (without server-only import)
const dataDirectory = path.join(process.cwd(), "data");
fs.mkdirSync(dataDirectory, { recursive: true });
const sqlite = new Database(path.join(dataDirectory, "workout.db"));
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");
migrateDatabase(sqlite);

// Exercise data structure
type ExerciseData = {
  canonicalName: string;
  muscleGroup: string;
  equipment: string | null;
  exerciseType?: "strength" | "cardio" | "hiit";
  aliases: {
    en: { primary: string; secondary?: string[] };
    "zh-TW": { primary: string; secondary?: string[] };
  };
};

const EXERCISE_SOURCE = {
  url: "https://github.com/yuhonas/free-exercise-db",
  revision: "b0eed061e1c832b3ed815fbaa4b45b3cdc14df49",
  license: "Unlicense",
  attribution:
    "Free Exercise DB by yuhonas; this app ships a local curated bilingual seed and no upstream media.",
};

// ~50 common gym exercises with bilingual aliases
const exerciseData: ExerciseData[] = [
  // Chest (8 exercises)
  {
    canonicalName: "barbell-bench-press",
    muscleGroup: "chest",
    equipment: "barbell",
    aliases: {
      en: { primary: "Barbell Bench Press", secondary: ["Bench Press", "Flat Bench Press"] },
      "zh-TW": { primary: "槓鈴臥推", secondary: ["臥推"] },
    },
  },
  {
    canonicalName: "incline-barbell-bench-press",
    muscleGroup: "chest",
    equipment: "barbell",
    aliases: {
      en: { primary: "Incline Barbell Bench Press", secondary: ["Incline Bench Press"] },
      "zh-TW": { primary: "上斜槓鈴臥推", secondary: ["上斜臥推"] },
    },
  },
  {
    canonicalName: "dumbbell-bench-press",
    muscleGroup: "chest",
    equipment: "dumbbell",
    aliases: {
      en: { primary: "Dumbbell Bench Press", secondary: ["DB Bench Press"] },
      "zh-TW": { primary: "啞鈴臥推" },
    },
  },
  {
    canonicalName: "incline-dumbbell-bench-press",
    muscleGroup: "chest",
    equipment: "dumbbell",
    aliases: {
      en: { primary: "Incline Dumbbell Bench Press", secondary: ["Incline DB Bench"] },
      "zh-TW": { primary: "上斜啞鈴臥推" },
    },
  },
  {
    canonicalName: "dumbbell-fly",
    muscleGroup: "chest",
    equipment: "dumbbell",
    aliases: {
      en: { primary: "Dumbbell Fly", secondary: ["DB Fly", "Chest Fly"] },
      "zh-TW": { primary: "啞鈴飛鳥", secondary: ["胸部飛鳥"] },
    },
  },
  {
    canonicalName: "cable-crossover",
    muscleGroup: "chest",
    equipment: "cable",
    aliases: {
      en: { primary: "Cable Crossover", secondary: ["Cable Fly"] },
      "zh-TW": { primary: "繩索夾胸", secondary: ["龍門架夾胸"] },
    },
  },
  {
    canonicalName: "machine-chest-press",
    muscleGroup: "chest",
    equipment: "machine",
    aliases: {
      en: { primary: "Machine Chest Press", secondary: ["Chest Press Machine"] },
      "zh-TW": { primary: "器械推胸" },
    },
  },
  {
    canonicalName: "push-up",
    muscleGroup: "chest",
    equipment: "bodyweight",
    aliases: {
      en: { primary: "Push-Up", secondary: ["Pushup", "Press Up"] },
      "zh-TW": { primary: "伏地挺身", secondary: ["掌上壓"] },
    },
  },

  // Back (8 exercises)
  {
    canonicalName: "barbell-row",
    muscleGroup: "back",
    equipment: "barbell",
    aliases: {
      en: { primary: "Barbell Row", secondary: ["Bent Over Row", "BB Row"] },
      "zh-TW": { primary: "槓鈴划船", secondary: ["俯身划船"] },
    },
  },
  {
    canonicalName: "dumbbell-row",
    muscleGroup: "back",
    equipment: "dumbbell",
    aliases: {
      en: { primary: "Dumbbell Row", secondary: ["DB Row", "One-Arm Row"] },
      "zh-TW": { primary: "啞鈴划船", secondary: ["單臂划船"] },
    },
  },
  {
    canonicalName: "pull-up",
    muscleGroup: "back",
    equipment: "bodyweight",
    aliases: {
      en: { primary: "Pull-Up", secondary: ["Pullup"] },
      "zh-TW": { primary: "引體向上" },
    },
  },
  {
    canonicalName: "lat-pulldown",
    muscleGroup: "back",
    equipment: "cable",
    aliases: {
      en: { primary: "Lat Pulldown", secondary: ["Lateral Pulldown"] },
      "zh-TW": { primary: "滑輪下拉", secondary: ["闊背下拉"] },
    },
  },
  {
    canonicalName: "seated-cable-row",
    muscleGroup: "back",
    equipment: "cable",
    aliases: {
      en: { primary: "Seated Cable Row", secondary: ["Seated Row"] },
      "zh-TW": { primary: "坐姿划船", secondary: ["繩索划船"] },
    },
  },
  {
    canonicalName: "t-bar-row",
    muscleGroup: "back",
    equipment: "barbell",
    aliases: {
      en: { primary: "T-Bar Row" },
      "zh-TW": { primary: "T槓划船" },
    },
  },
  {
    canonicalName: "face-pull",
    muscleGroup: "back",
    equipment: "cable",
    aliases: {
      en: { primary: "Face Pull", secondary: ["Cable Face Pull"] },
      "zh-TW": { primary: "繩索面拉", secondary: ["臉拉"] },
    },
  },
  {
    canonicalName: "deadlift",
    muscleGroup: "back",
    equipment: "barbell",
    aliases: {
      en: { primary: "Deadlift", secondary: ["Conventional Deadlift"] },
      "zh-TW": { primary: "硬舉", secondary: ["傳統硬舉"] },
    },
  },

  // Shoulders (7 exercises)
  {
    canonicalName: "overhead-press",
    muscleGroup: "shoulders",
    equipment: "barbell",
    aliases: {
      en: { primary: "Overhead Press", secondary: ["Military Press", "Shoulder Press"] },
      "zh-TW": { primary: "過頭肩推", secondary: ["軍推", "肩推"] },
    },
  },
  {
    canonicalName: "dumbbell-shoulder-press",
    muscleGroup: "shoulders",
    equipment: "dumbbell",
    aliases: {
      en: { primary: "Dumbbell Shoulder Press", secondary: ["DB Shoulder Press"] },
      "zh-TW": { primary: "啞鈴肩推" },
    },
  },
  {
    canonicalName: "lateral-raise",
    muscleGroup: "shoulders",
    equipment: "dumbbell",
    aliases: {
      en: { primary: "Lateral Raise", secondary: ["Side Lateral Raise", "Side Raise"] },
      "zh-TW": { primary: "側平舉", secondary: ["啞鈴側平舉"] },
    },
  },
  {
    canonicalName: "front-raise",
    muscleGroup: "shoulders",
    equipment: "dumbbell",
    aliases: {
      en: { primary: "Front Raise" },
      "zh-TW": { primary: "前平舉" },
    },
  },
  {
    canonicalName: "reverse-fly",
    muscleGroup: "shoulders",
    equipment: "dumbbell",
    aliases: {
      en: { primary: "Reverse Fly", secondary: ["Rear Delt Fly"] },
      "zh-TW": { primary: "反向飛鳥", secondary: ["後三角飛鳥"] },
    },
  },
  {
    canonicalName: "arnold-press",
    muscleGroup: "shoulders",
    equipment: "dumbbell",
    aliases: {
      en: { primary: "Arnold Press" },
      "zh-TW": { primary: "阿諾推舉" },
    },
  },
  {
    canonicalName: "upright-row",
    muscleGroup: "shoulders",
    equipment: "barbell",
    aliases: {
      en: { primary: "Upright Row", secondary: ["Barbell Upright Row"] },
      "zh-TW": { primary: "直立划船", secondary: ["槓鈴直立划船"] },
    },
  },

  // Arms (8 exercises)
  {
    canonicalName: "barbell-curl",
    muscleGroup: "arms",
    equipment: "barbell",
    aliases: {
      en: { primary: "Barbell Curl", secondary: ["BB Curl", "Bicep Curl"] },
      "zh-TW": { primary: "槓鈴彎舉", secondary: ["二頭彎舉"] },
    },
  },
  {
    canonicalName: "dumbbell-curl",
    muscleGroup: "arms",
    equipment: "dumbbell",
    aliases: {
      en: { primary: "Dumbbell Curl", secondary: ["DB Curl"] },
      "zh-TW": { primary: "啞鈴彎舉" },
    },
  },
  {
    canonicalName: "hammer-curl",
    muscleGroup: "arms",
    equipment: "dumbbell",
    aliases: {
      en: { primary: "Hammer Curl", secondary: ["Neutral Grip Curl"] },
      "zh-TW": { primary: "錘式彎舉" },
    },
  },
  {
    canonicalName: "preacher-curl",
    muscleGroup: "arms",
    equipment: "dumbbell",
    aliases: {
      en: { primary: "Preacher Curl" },
      "zh-TW": { primary: "牧師彎舉", secondary: ["斜托彎舉"] },
    },
  },
  {
    canonicalName: "tricep-pushdown",
    muscleGroup: "arms",
    equipment: "cable",
    aliases: {
      en: { primary: "Tricep Pushdown", secondary: ["Triceps Pushdown", "Cable Pushdown"] },
      "zh-TW": { primary: "三頭下壓", secondary: ["繩索下壓"] },
    },
  },
  {
    canonicalName: "overhead-tricep-extension",
    muscleGroup: "arms",
    equipment: "dumbbell",
    aliases: {
      en: { primary: "Overhead Tricep Extension", secondary: ["Tricep Extension"] },
      "zh-TW": { primary: "過頭三頭伸展", secondary: ["三頭伸展"] },
    },
  },
  {
    canonicalName: "skull-crusher",
    muscleGroup: "arms",
    equipment: "barbell",
    aliases: {
      en: { primary: "Skull Crusher", secondary: ["Lying Tricep Extension"] },
      "zh-TW": { primary: "槓鈴臥推伸展", secondary: ["頭骨粉碎者"] },
    },
  },
  {
    canonicalName: "dip",
    muscleGroup: "arms",
    equipment: "bodyweight",
    aliases: {
      en: { primary: "Dip", secondary: ["Tricep Dip", "Parallel Bar Dip"] },
      "zh-TW": { primary: "雙槓撐體", secondary: ["三頭撐體"] },
    },
  },

  // Legs (10 exercises)
  {
    canonicalName: "barbell-squat",
    muscleGroup: "legs",
    equipment: "barbell",
    aliases: {
      en: { primary: "Barbell Squat", secondary: ["Back Squat", "Squat"] },
      "zh-TW": { primary: "槓鈴深蹲", secondary: ["背槓深蹲", "深蹲"] },
    },
  },
  {
    canonicalName: "front-squat",
    muscleGroup: "legs",
    equipment: "barbell",
    aliases: {
      en: { primary: "Front Squat" },
      "zh-TW": { primary: "前蹲舉" },
    },
  },
  {
    canonicalName: "leg-press",
    muscleGroup: "legs",
    equipment: "machine",
    aliases: {
      en: { primary: "Leg Press" },
      "zh-TW": { primary: "腿推舉", secondary: ["器械腿推"] },
    },
  },
  {
    canonicalName: "leg-extension",
    muscleGroup: "legs",
    equipment: "machine",
    aliases: {
      en: { primary: "Leg Extension" },
      "zh-TW": { primary: "腿伸展", secondary: ["股四頭伸展"] },
    },
  },
  {
    canonicalName: "leg-curl",
    muscleGroup: "legs",
    equipment: "machine",
    aliases: {
      en: { primary: "Leg Curl", secondary: ["Hamstring Curl"] },
      "zh-TW": { primary: "腿彎舉", secondary: ["大腿後側彎舉"] },
    },
  },
  {
    canonicalName: "romanian-deadlift",
    muscleGroup: "legs",
    equipment: "barbell",
    aliases: {
      en: { primary: "Romanian Deadlift", secondary: ["RDL"] },
      "zh-TW": { primary: "羅馬尼亞硬舉" },
    },
  },
  {
    canonicalName: "bulgarian-split-squat",
    muscleGroup: "legs",
    equipment: "dumbbell",
    aliases: {
      en: { primary: "Bulgarian Split Squat", secondary: ["Split Squat"] },
      "zh-TW": { primary: "保加利亞分腿蹲", secondary: ["分腿蹲"] },
    },
  },
  {
    canonicalName: "calf-raise",
    muscleGroup: "legs",
    equipment: "machine",
    aliases: {
      en: { primary: "Calf Raise", secondary: ["Standing Calf Raise"] },
      "zh-TW": { primary: "提踵", secondary: ["小腿提踵"] },
    },
  },
  {
    canonicalName: "hip-thrust",
    muscleGroup: "legs",
    equipment: "barbell",
    aliases: {
      en: { primary: "Hip Thrust", secondary: ["Barbell Hip Thrust"] },
      "zh-TW": { primary: "臀推", secondary: ["槓鈴臀推"] },
    },
  },
  {
    canonicalName: "goblet-squat",
    muscleGroup: "legs",
    equipment: "dumbbell",
    aliases: {
      en: { primary: "Goblet Squat" },
      "zh-TW": { primary: "高腳杯深蹲", secondary: ["酒杯深蹲"] },
    },
  },

  // Core (9 exercises)
  {
    canonicalName: "plank",
    muscleGroup: "core",
    equipment: "bodyweight",
    aliases: {
      en: { primary: "Plank", secondary: ["Front Plank"] },
      "zh-TW": { primary: "平板撐", secondary: ["棒式"] },
    },
  },
  {
    canonicalName: "hanging-leg-raise",
    muscleGroup: "core",
    equipment: "bodyweight",
    aliases: {
      en: { primary: "Hanging Leg Raise", secondary: ["Leg Raise"] },
      "zh-TW": { primary: "懸掛舉腿", secondary: ["吊掛舉腿"] },
    },
  },
  {
    canonicalName: "cable-crunch",
    muscleGroup: "core",
    equipment: "cable",
    aliases: {
      en: { primary: "Cable Crunch", secondary: ["Kneeling Cable Crunch"] },
      "zh-TW": { primary: "繩索捲腹", secondary: ["跪姿捲腹"] },
    },
  },
  {
    canonicalName: "ab-wheel-rollout",
    muscleGroup: "core",
    equipment: "bodyweight",
    aliases: {
      en: { primary: "Ab Wheel Rollout", secondary: ["Ab Rollout"] },
      "zh-TW": { primary: "腹輪滾輪", secondary: ["健腹輪"] },
    },
  },
  {
    canonicalName: "russian-twist",
    muscleGroup: "core",
    equipment: "bodyweight",
    aliases: {
      en: { primary: "Russian Twist", secondary: ["Seated Twist"] },
      "zh-TW": { primary: "俄羅斯轉體", secondary: ["坐姿轉體"] },
    },
  },
  {
    canonicalName: "bicycle-crunch",
    muscleGroup: "core",
    equipment: "bodyweight",
    aliases: {
      en: { primary: "Bicycle Crunch" },
      "zh-TW": { primary: "腳踏車捲腹" },
    },
  },
  {
    canonicalName: "mountain-climber",
    muscleGroup: "core",
    equipment: "bodyweight",
    aliases: {
      en: { primary: "Mountain Climber" },
      "zh-TW": { primary: "登山者" },
    },
  },
  {
    canonicalName: "side-plank",
    muscleGroup: "core",
    equipment: "bodyweight",
    aliases: {
      en: { primary: "Side Plank" },
      "zh-TW": { primary: "側平板撐", secondary: ["側棒式"] },
    },
  },
  {
    canonicalName: "dead-bug",
    muscleGroup: "core",
    equipment: "bodyweight",
    aliases: {
      en: { primary: "Dead Bug" },
      "zh-TW": { primary: "死蟲式" },
    },
  },

  // Cardio and conditioning activities
  {
    canonicalName: "treadmill-walk-run",
    muscleGroup: "cardio",
    equipment: "treadmill",
    exerciseType: "cardio",
    aliases: {
      en: { primary: "Treadmill Walk / Run", secondary: ["Treadmill", "Indoor Run"] },
      "zh-TW": { primary: "跑步機走路／跑步", secondary: ["跑步機", "室內跑步"] },
    },
  },
  {
    canonicalName: "stationary-bike",
    muscleGroup: "cardio",
    equipment: "stationary-bike",
    exerciseType: "cardio",
    aliases: {
      en: { primary: "Stationary Bike", secondary: ["Indoor Cycling", "Spin Bike"] },
      "zh-TW": { primary: "飛輪車", secondary: ["室內單車", "健身車"] },
    },
  },
  {
    canonicalName: "rowing-machine",
    muscleGroup: "cardio",
    equipment: "rowing-machine",
    exerciseType: "cardio",
    aliases: {
      en: { primary: "Rowing Machine", secondary: ["Indoor Row", "Row Erg"] },
      "zh-TW": { primary: "划船機", secondary: ["室內划船", "划船測功儀"] },
    },
  },
  {
    canonicalName: "elliptical",
    muscleGroup: "cardio",
    equipment: "elliptical",
    exerciseType: "cardio",
    aliases: {
      en: { primary: "Elliptical", secondary: ["Elliptical Trainer", "Cross Trainer"] },
      "zh-TW": { primary: "橢圓機", secondary: ["橢圓訓練機", "交叉訓練機"] },
    },
  },
  {
    canonicalName: "stair-climber",
    muscleGroup: "cardio",
    equipment: "stair-climber",
    exerciseType: "cardio",
    aliases: {
      en: { primary: "Stair Climber", secondary: ["StairMill", "Stepper"] },
      "zh-TW": { primary: "階梯機", secondary: ["登階機", "踏步機"] },
    },
  },
  {
    canonicalName: "hiit-circuit",
    muscleGroup: "hiit",
    equipment: "bodyweight",
    exerciseType: "hiit",
    aliases: {
      en: { primary: "HIIT Circuit", secondary: ["High-Intensity Interval Circuit", "HIIT"] },
      "zh-TW": { primary: "高強度間歇循環", secondary: ["高強度間歇訓練", "HIIT"] },
    },
  },
];

// Seed function
async function seed() {
  console.log("Starting exercise database seed...");

  try {
    // Use a transaction for atomic seeding
    sqlite.exec("BEGIN TRANSACTION");

    let exerciseCount = 0;
    let aliasCount = 0;
    const upsertExercise = sqlite.prepare(
      `INSERT INTO exercises (
        id, canonical_name, muscle_group, equipment, exercise_type, is_custom, user_id
      ) VALUES (?, ?, ?, ?, ?, 0, NULL)
      ON CONFLICT(id) DO UPDATE SET
        canonical_name = excluded.canonical_name,
        muscle_group = excluded.muscle_group,
        equipment = excluded.equipment,
        exercise_type = excluded.exercise_type,
        is_custom = 0,
        user_id = NULL,
        updated_at = CURRENT_TIMESTAMP`
    );
    const upsertAlias = sqlite.prepare(
      `INSERT INTO exercise_aliases (
        id, exercise_id, alias, language, is_primary
      ) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        exercise_id = excluded.exercise_id,
        alias = excluded.alias,
        language = excluded.language,
        is_primary = excluded.is_primary`
    );
    const insertMetadata = sqlite.prepare(
      `INSERT INTO exercise_metadata (
        exercise_id, instructions, cues, precautions, alternatives,
        difficulty, movement_pattern, primary_muscles, secondary_muscles,
        source_url, source_revision, license, attribution
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(exercise_id) DO UPDATE SET
        instructions = excluded.instructions,
        cues = excluded.cues,
        precautions = excluded.precautions,
        alternatives = excluded.alternatives,
        difficulty = excluded.difficulty,
        movement_pattern = excluded.movement_pattern,
        primary_muscles = excluded.primary_muscles,
        secondary_muscles = excluded.secondary_muscles,
        source_url = excluded.source_url,
        source_revision = excluded.source_revision,
        license = excluded.license,
        attribution = excluded.attribution,
        updated_at = CURRENT_TIMESTAMP`
    );

    // Stable IDs plus upserts make this safe to rerun without breaking workout
    // foreign keys or deleting locally curated metadata.
    console.log("Upserting exercises and aliases...");
    for (const exercise of exerciseData) {
      const exerciseId = `ex_${exercise.canonicalName.replace(/-/g, "_")}`;

      upsertExercise.run(
        exerciseId,
        exercise.canonicalName,
        exercise.muscleGroup,
        exercise.equipment,
        exercise.exerciseType ?? "strength"
      );
      exerciseCount++;

      // Insert English aliases
      const enPrimary = exercise.aliases.en.primary;
      const enAliasIdPrimary = `alias_${exercise.canonicalName}_en_0`;
      upsertAlias.run(enAliasIdPrimary, exerciseId, enPrimary, "en", 1);
      aliasCount++;

      // Insert secondary English aliases
      if (exercise.aliases.en.secondary) {
        for (let i = 0; i < exercise.aliases.en.secondary.length; i++) {
          const enAliasId = `alias_${exercise.canonicalName}_en_${i + 1}`;
          upsertAlias.run(enAliasId, exerciseId, exercise.aliases.en.secondary[i], "en", 0);
          aliasCount++;
        }
      }

      // Insert Chinese primary alias
      const zhPrimary = exercise.aliases["zh-TW"].primary;
      const zhAliasIdPrimary = `alias_${exercise.canonicalName}_zh_0`;
      upsertAlias.run(zhAliasIdPrimary, exerciseId, zhPrimary, "zh-TW", 1);
      aliasCount++;

      // Insert secondary Chinese aliases
      if (exercise.aliases["zh-TW"].secondary) {
        for (let i = 0; i < exercise.aliases["zh-TW"].secondary.length; i++) {
          const zhAliasId = `alias_${exercise.canonicalName}_zh_${i + 1}`;
          upsertAlias.run(zhAliasId, exerciseId, exercise.aliases["zh-TW"].secondary[i], "zh-TW", 0);
          aliasCount++;
        }
      }

      const guide = buildExerciseGuide({
        canonicalName: exercise.canonicalName,
        nameEn: exercise.aliases.en.primary,
        nameZh: exercise.aliases["zh-TW"].primary,
        muscleGroup: exercise.muscleGroup,
        equipment: exercise.equipment,
      });

      insertMetadata.run(
        exerciseId,
        serializeGuideText(guide.instructions),
        serializeGuideText(guide.cues),
        serializeGuideText(guide.precautions),
        serializeGuideText(guide.alternatives),
        guide.difficulty,
        guide.movementPattern,
        serializeGuideList(guide.primaryMuscles),
        serializeGuideList(guide.secondaryMuscles),
        EXERCISE_SOURCE.url,
        EXERCISE_SOURCE.revision,
        EXERCISE_SOURCE.license,
        EXERCISE_SOURCE.attribution
      );
    }

    sqlite.exec("COMMIT");
    console.log(`\n✓ Seeding complete!`);
    console.log(`  - ${exerciseCount} exercises upserted`);
    console.log(`  - ${aliasCount} aliases upserted`);
  } catch (error) {
    sqlite.exec("ROLLBACK");
    console.error("Seeding failed:", error);
    process.exit(1);
  } finally {
    sqlite.close();
  }
}

// Run seed
seed();
