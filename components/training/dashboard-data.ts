export const TRAINING_BODY_PARTS = [
  "chest",
  "back",
  "shoulders",
  "arms",
  "legs",
  "core",
] as const;

import { getTrainingAnalyticsForUser } from "@/lib/queries/progress";

export type TrainingBodyPart = (typeof TRAINING_BODY_PARTS)[number];

export type TrainingDashboardStatus = "empty" | "partial" | "ready";

export interface TrainingDashboardWindow {
  workouts: number;
  completedSets: number;
  strengthTonnageKg: number;
  cardioMinutes: number;
  distance: number;
  distanceUnit: "km" | "mi" | "m" | "yd" | null;
}

export interface TrainingBodyPartCoverage {
  bodyPart: TrainingBodyPart;
  directSets: number;
  estimatedSets: number;
  lastTrainedAt: string | null;
}

export interface TrainingRecommendation {
  bodyPart: TrainingBodyPart;
  /** Used by the stats engine for sorting; the UI intentionally does not show it. */
  score: number;
  /** A short explanation assembled from known coverage and recency facts. */
  reason: string;
}

/**
 * Contract for the future stats query. Keep this independent from Drizzle so
 * the dashboard remains a presentational consumer of the stats-engine result.
 */
export interface TrainingDashboardQueryResult {
  sevenDay: TrainingDashboardWindow;
  twentyEightDay: TrainingDashboardWindow;
  coverage: TrainingBodyPartCoverage[];
  recommendations: TrainingRecommendation[];
}

export interface TrainingDashboardData extends TrainingDashboardQueryResult {
  status: TrainingDashboardStatus;
}

/**
 * Typed adapter boundary for the stats-engine worktree.
 *
 * Keep the Drizzle/server-only query behind this adapter so the dashboard
 * components remain presentational and the analytics contract stays typed.
 */
export async function getTrainingDashboardQueryResult(
  userId: string,
): Promise<TrainingDashboardQueryResult | null> {
  const analytics = await getTrainingAnalyticsForUser(userId);
  const toWindow = (summary: typeof analytics.sevenDay): TrainingDashboardWindow => ({
    workouts: summary.workouts,
    completedSets: summary.completedSets,
    strengthTonnageKg: summary.strengthTonnageKg,
    cardioMinutes: summary.cardioMinutes,
    distance: summary.distanceKm,
    distanceUnit: summary.distanceKm > 0 ? "km" : null,
  });

  return {
    sevenDay: toWindow(analytics.sevenDay),
    twentyEightDay: toWindow(analytics.twentyEightDay),
    coverage: analytics.sevenDay.bodyPartCoverage.map((item) => ({
      bodyPart: item.muscleGroup,
      directSets: item.directSets,
      estimatedSets: item.totalEstimatedSets,
      lastTrainedAt: item.lastTrainedDate,
    })),
    recommendations: analytics.recommendations
      .filter((item): item is typeof item & { muscleGroup: TrainingBodyPart } =>
        TRAINING_BODY_PARTS.includes(item.muscleGroup as TrainingBodyPart)
      )
      .map((item) => ({
        bodyPart: item.muscleGroup,
        score: item.score,
        reason: item.reason,
      })),
  };
}

export function adaptTrainingDashboardData(
  result: TrainingDashboardQueryResult | null | undefined,
): TrainingDashboardData | null {
  if (!result) return null;

  const hasRecentActivity =
    result.sevenDay.workouts > 0 ||
    result.sevenDay.completedSets > 0 ||
    result.sevenDay.cardioMinutes > 0 ||
    result.sevenDay.distance > 0;
  const hasCoverage = result.coverage.some(
    (item) => item.directSets > 0 || item.estimatedSets > 0,
  );

  let status: TrainingDashboardStatus = "ready";
  if (!hasRecentActivity && !hasCoverage && result.recommendations.length === 0) {
    status = "empty";
  } else if (
    result.coverage.length < TRAINING_BODY_PARTS.length ||
    result.recommendations.length === 0
  ) {
    status = "partial";
  }

  return { ...result, status };
}
