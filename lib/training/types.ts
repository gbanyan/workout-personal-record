export const BODY_PARTS = [
  "chest",
  "back",
  "shoulders",
  "arms",
  "legs",
  "core",
] as const;

export type BodyPart = (typeof BODY_PARTS)[number];
export type TrainingExerciseType = "strength" | "cardio" | "hiit" | (string & {});

/**
 * The intentionally small boundary between the database query and the pure
 * analytics engine. Foundation may add columns without making the engine
 * depend on the generated Drizzle table type.
 */
export interface TrainingSetRow {
  workoutId: string;
  workoutDate?: string | null;
  date?: string | null;
  exerciseId?: string | null;
  exerciseType?: TrainingExerciseType | null;
  muscleGroup?: string | null;
  primaryMuscles?: unknown;
  secondaryMuscles?: unknown;
  metadata?: {
    primaryMuscles?: unknown;
    secondaryMuscles?: unknown;
  } | null;
  setType?: string | null;
  completed?: boolean | null;
  load?: string | number | null;
  loadUnit?: string | null;
  reps?: number | string | null;
  durationSeconds?: number | string | null;
  distance?: string | number | null;
  /** Added by the foundation migration; km is the current default. */
  distanceUnit?: string | null;
  createdAt?: string | null;
}

export interface BodyPartCoverage {
  muscleGroup: BodyPart;
  /** Primary attribution is the direct-set count. */
  primarySets: number;
  directSets: number;
  secondarySets: number;
  totalEstimatedSets: number;
  estimatedSets: number;
  /** Primary tonnage plus secondary tonnage at the 0.5 attribution weight. */
  tonnageKg: number;
  lastTrainedDate: string | null;
  /** Kept separate so a secondary-only exposure does not trigger the guard. */
  lastDirectTrainedDate: string | null;
}

export interface TrainingTotals {
  workouts: number;
  completedSets: number;
  strengthTonnageKg: number;
  cardioMinutes: number;
  cardioDistanceKm: number;
  /** Alias kept for dashboard consumers that call the metric simply distance. */
  distanceKm: number;
}

export interface TrainingSummary extends TrainingTotals {
  date: string;
  rollingWindowDays: 7 | 28;
  startDate: string;
  endDate: string;
  bodyPartCoverage: BodyPartCoverage[];
  /** Compatibility name matching the original product brief. */
  muscleVolumes: BodyPartCoverage[];
  lastTrainedDates: Record<BodyPart, string | null>;
}

export interface TrainingRecommendation {
  muscleGroup: string;
  score: number;
  reason: string;
  confidenceText: string;
}

export interface TrainingAnalytics {
  asOfDate: string;
  sevenDay: TrainingSummary;
  twentyEightDay: TrainingSummary;
  /** Aliases make the 7/28-day contract easy to consume from UI code. */
  last7Days: TrainingSummary;
  last28Days: TrainingSummary;
  recommendations: TrainingRecommendation[];
  coldStart: boolean;
  fallbackUsed: boolean;
}

export interface TrainingAnalyticsOptions {
  targetDate?: string | Date;
  recencyGuardHours?: number;
  recommendationLimit?: number;
}
