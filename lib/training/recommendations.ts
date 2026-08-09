import {
  BODY_PARTS,
  type BodyPart,
  type BodyPartCoverage,
  type TrainingRecommendation,
} from "./types";

const DEFAULT_RECENCY_GUARD_HOURS = 48;
const DEFAULT_RECOMMENDATION_LIMIT = 3;

function daysBetween(later: string, earlier: string): number {
  const laterTime = Date.parse(`${later}T00:00:00Z`);
  const earlierTime = Date.parse(`${earlier}T00:00:00Z`);
  return Math.max(0, Math.round((laterTime - earlierTime) / 86_400_000));
}

function recommendationReason(
  coverage: BodyPartCoverage,
  targetDate: string,
  recencyGuardHours: number
): string {
  const facts: string[] = [];
  if (coverage.totalEstimatedSets < 5) facts.push("low recent volume");
  if (!coverage.lastDirectTrainedDate) {
    facts.push("not trained in the last 7 days");
  } else {
    const hoursSince = daysBetween(targetDate, coverage.lastDirectTrainedDate) * 24;
    if (hoursSince >= recencyGuardHours) {
      facts.push(`not trained in the last ${recencyGuardHours} hours`);
    }
  }

  if (facts.length === 0) facts.push("lower recent volume than the other options");
  return facts.join(" and ");
}

function coldStartRecommendations(): TrainingRecommendation[] {
  return [
    {
      muscleGroup: "Full Body",
      score: 0,
      reason: "no recent workout history",
      confidenceText:
        "Recommending Full Body because there is no recent workout history; a balanced starting point is available.",
    },
    {
      muscleGroup: "Upper Body",
      score: 0,
      reason: "no recent workout history",
      confidenceText:
        "Upper Body is a balanced alternative because there is no recent workout history.",
    },
    {
      muscleGroup: "Lower Body",
      score: 0,
      reason: "no recent workout history",
      confidenceText:
        "Lower Body is a balanced alternative because there is no recent workout history.",
    },
  ];
}

export function recommendBodyParts(
  coverage: BodyPartCoverage[],
  options: {
    targetDate: string;
    hasRecentHistory: boolean;
    recencyGuardHours?: number;
    limit?: number;
  }
): { recommendations: TrainingRecommendation[]; coldStart: boolean } {
  const recencyGuardHours =
    Number.isFinite(options.recencyGuardHours) && (options.recencyGuardHours ?? 0) >= 0
      ? Math.trunc(options.recencyGuardHours as number)
      : DEFAULT_RECENCY_GUARD_HOURS;
  const limit = Number.isFinite(options.limit) && (options.limit ?? 0) > 0
    ? Math.min(Math.trunc(options.limit as number), 3)
    : DEFAULT_RECOMMENDATION_LIMIT;

  if (!options.hasRecentHistory) {
    return { recommendations: coldStartRecommendations().slice(0, limit), coldStart: true };
  }

  const order = new Map<BodyPart, number>(BODY_PARTS.map((part, index) => [part, index]));
  const candidates = coverage
    .filter((item) => {
      if (!item.lastDirectTrainedDate) return true;
      const hoursSince = daysBetween(options.targetDate, item.lastDirectTrainedDate) * 24;
      return hoursSince >= recencyGuardHours;
    })
    .map((item) => {
      let score = 100 - item.totalEstimatedSets * 10;
      if (item.totalEstimatedSets < 5) score += 15;
      if (item.totalEstimatedSets > 18) score -= 30;
      if (!item.lastDirectTrainedDate) score += 30;
      else if (daysBetween(options.targetDate, item.lastDirectTrainedDate) >= 2) score += 20;

      const reason = recommendationReason(item, options.targetDate, recencyGuardHours);
      return {
        muscleGroup: item.muscleGroup,
        score,
        reason,
        confidenceText: `Recommending ${titleCase(item.muscleGroup)} because it has ${reason}.`,
        volume: item.totalEstimatedSets,
      };
    });

  candidates.sort(
    (left, right) =>
      right.score - left.score ||
      left.volume - right.volume ||
      (order.get(left.muscleGroup as BodyPart) ?? Number.MAX_SAFE_INTEGER) -
        (order.get(right.muscleGroup as BodyPart) ?? Number.MAX_SAFE_INTEGER)
  );

  if (candidates.length === 0) {
    return {
      recommendations: [
        {
          muscleGroup: "Full Body",
          score: 0,
          reason: "all tracked body parts have a recent direct session",
          confidenceText:
            "A Full Body session is the general fallback because all tracked body parts have a recent direct session.",
        },
      ],
      coldStart: false,
    };
  }

  return { recommendations: candidates.slice(0, limit), coldStart: false };
}

function titleCase(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function staticRecommendationFallback(): TrainingRecommendation[] {
  return [
    {
      muscleGroup: "Full Body",
      score: 0,
      reason: "training history is temporarily unavailable",
      confidenceText:
        "A Full Body session is the general fallback while training history is temporarily unavailable.",
    },
  ];
}
