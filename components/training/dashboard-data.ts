export const TRAINING_BODY_PARTS = [
  "chest",
  "back",
  "shoulders",
  "arms",
  "legs",
  "core",
] as const;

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
 * This branch deliberately returns null because the future statistics query
 * is not available here. The integrator should replace this implementation
 * with the query call and keep `adaptTrainingDashboardData` at the boundary.
 * It must not manufacture values from the legacy volume-trend query.
 */
export async function getTrainingDashboardQueryResult(
  userId: string,
): Promise<TrainingDashboardQueryResult | null> {
  void userId;
  return null;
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
