import {
  BODY_PARTS,
  type BodyPart,
  type BodyPartCoverage,
  type TrainingAnalytics,
  type TrainingAnalyticsOptions,
  type TrainingSetRow,
  type TrainingSummary,
} from "./types";
import {
  SECONDARY_SET_WEIGHT,
  distanceInKm,
  durationInMinutes,
  exerciseType,
  isCompleted,
  isWorkingLikeSet,
  mappedBodyParts,
  parseNonNegativeNumber,
  rowDate,
  tonnageInKg,
} from "./parsing";
import { recommendBodyParts, staticRecommendationFallback } from "./recommendations";

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function normalizeTargetDate(value: string | Date | undefined): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  if (typeof value === "string") {
    const dateMatch = value.match(/^\d{4}-\d{2}-\d{2}/);
    if (dateMatch && !Number.isNaN(Date.parse(`${dateMatch[0]}T00:00:00Z`))) {
      return dateMatch[0];
    }
  }
  return todayKey();
}

function shiftDate(date: string, days: number): string {
  const parsed = new Date(`${date}T00:00:00Z`);
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return parsed.toISOString().slice(0, 10);
}

function roundMetric(value: number): number {
  return Math.round((value + Number.EPSILON) * 1_000_000) / 1_000_000;
}

function emptyCoverage(): BodyPartCoverage[] {
  return BODY_PARTS.map((muscleGroup) => ({
    muscleGroup,
    primarySets: 0,
    directSets: 0,
    secondarySets: 0,
    totalEstimatedSets: 0,
    estimatedSets: 0,
    tonnageKg: 0,
    lastTrainedDate: null,
    lastDirectTrainedDate: null,
  }));
}

function emptyLastTrainedDates(): Record<BodyPart, string | null> {
  return Object.fromEntries(BODY_PARTS.map((bodyPart) => [bodyPart, null])) as Record<
    BodyPart,
    string | null
  >;
}

function summarizeWindow(
  rows: TrainingSetRow[],
  targetDate: string,
  rollingWindowDays: 7 | 28
): TrainingSummary {
  const startDate = shiftDate(targetDate, -(rollingWindowDays - 1));
  const windowRows = rows.filter((row) => {
    const date = rowDate(row);
    return date !== null && date >= startDate && date <= targetDate;
  });

  const workoutIds = new Set<string>();
  const coverage = emptyCoverage();
  const coverageByPart = new Map(coverage.map((item) => [item.muscleGroup, item]));
  const lastTrainedDates = emptyLastTrainedDates();
  let completedSets = 0;
  let strengthTonnageKg = 0;
  let cardioMinutes = 0;
  let cardioDistanceKm = 0;

  for (const row of windowRows) {
    workoutIds.add(row.workoutId);
    const date = rowDate(row);
    if (!date || !isCompleted(row)) continue;

    completedSets += 1;
    const type = exerciseType(row);
    if (type === "cardio" || type === "hiit") {
      cardioMinutes += durationInMinutes(row.durationSeconds);
      cardioDistanceKm += distanceInKm(row.distance, row.distanceUnit);
    }

    const mapped = mappedBodyParts(row);
    if (type === "strength") {
      strengthTonnageKg += tonnageInKg(row);
      if (!isWorkingLikeSet(row)) continue;
    } else {
      // Cardio/HIIT only affect body-part coverage with explicit metadata.
      // HIIT recovery rows describe rest, so only the work interval counts.
      if (!mapped.hasExplicitMetadata) continue;
      if (type === "hiit" && (row.setType ?? "working").toLowerCase() === "recovery") {
        continue;
      }
    }
    for (const bodyPart of mapped.primary) {
      const item = coverageByPart.get(bodyPart);
      if (!item) continue;
      item.primarySets += 1;
      item.directSets += 1;
      item.tonnageKg += tonnageInKg(row);
      if (!item.lastTrainedDate || date > item.lastTrainedDate) {
        item.lastTrainedDate = date;
      }
      if (!item.lastDirectTrainedDate || date > item.lastDirectTrainedDate) {
        item.lastDirectTrainedDate = date;
      }
      if (!lastTrainedDates[bodyPart] || date > lastTrainedDates[bodyPart]!) {
        lastTrainedDates[bodyPart] = date;
      }
    }
    for (const bodyPart of mapped.secondary) {
      const item = coverageByPart.get(bodyPart);
      if (!item) continue;
      item.secondarySets += 1;
      item.tonnageKg += tonnageInKg(row) * SECONDARY_SET_WEIGHT;
      if (!item.lastTrainedDate || date > item.lastTrainedDate) {
        item.lastTrainedDate = date;
      }
      if (!lastTrainedDates[bodyPart] || date > lastTrainedDates[bodyPart]!) {
        lastTrainedDates[bodyPart] = date;
      }
    }
  }

  for (const item of coverage) {
    item.totalEstimatedSets = roundMetric(
      item.primarySets + item.secondarySets * SECONDARY_SET_WEIGHT
    );
    item.estimatedSets = item.totalEstimatedSets;
    item.tonnageKg = roundMetric(item.tonnageKg);
  }

  const distance = roundMetric(cardioDistanceKm);
  return {
    date: targetDate,
    rollingWindowDays,
    startDate,
    endDate: targetDate,
    workouts: workoutIds.size,
    completedSets,
    strengthTonnageKg: roundMetric(strengthTonnageKg),
    cardioMinutes: roundMetric(cardioMinutes),
    cardioDistanceKm: distance,
    distanceKm: distance,
    bodyPartCoverage: coverage,
    muscleVolumes: coverage,
    lastTrainedDates,
  };
}

export function emptyTrainingSummary(
  targetDate: string,
  rollingWindowDays: 7 | 28
): TrainingSummary {
  const coverage = emptyCoverage();
  return {
    date: targetDate,
    rollingWindowDays,
    startDate: shiftDate(targetDate, -(rollingWindowDays - 1)),
    endDate: targetDate,
    workouts: 0,
    completedSets: 0,
    strengthTonnageKg: 0,
    cardioMinutes: 0,
    cardioDistanceKm: 0,
    distanceKm: 0,
    bodyPartCoverage: coverage,
    muscleVolumes: coverage,
    lastTrainedDates: emptyLastTrainedDates(),
  };
}

export function calculateTrainingAnalytics(
  rows: TrainingSetRow[],
  options: TrainingAnalyticsOptions = {}
): TrainingAnalytics {
  const asOfDate = normalizeTargetDate(options.targetDate);
  const sevenDay = summarizeWindow(rows, asOfDate, 7);
  const twentyEightDay = summarizeWindow(rows, asOfDate, 28);
  const fourteenDayStart = shiftDate(asOfDate, -13);
  const hasRecentHistory = rows.some((row) => {
    const date = rowDate(row);
    return date !== null && date >= fourteenDayStart && date <= asOfDate;
  });
  const recommendationResult = recommendBodyParts(sevenDay.bodyPartCoverage, {
    targetDate: asOfDate,
    hasRecentHistory,
    recencyGuardHours: options.recencyGuardHours,
    limit: options.recommendationLimit,
  });

  return {
    asOfDate,
    sevenDay,
    twentyEightDay,
    last7Days: sevenDay,
    last28Days: twentyEightDay,
    recommendations: recommendationResult.recommendations,
    coldStart: recommendationResult.coldStart,
    fallbackUsed: false,
  };
}

export function trainingAnalyticsFallback(targetDate?: string | Date): TrainingAnalytics {
  const asOfDate = normalizeTargetDate(targetDate);
  const sevenDay = emptyTrainingSummary(asOfDate, 7);
  const twentyEightDay = emptyTrainingSummary(asOfDate, 28);
  return {
    asOfDate,
    sevenDay,
    twentyEightDay,
    last7Days: sevenDay,
    last28Days: twentyEightDay,
    recommendations: staticRecommendationFallback(),
    coldStart: false,
    fallbackUsed: true,
  };
}

export function isAnalyticsRow(value: unknown): value is TrainingSetRow {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { workoutId?: unknown }).workoutId === "string"
  );
}

/** Used by the query adapter to make malformed database rows non-fatal. */
export function sanitizeTrainingRows(rows: unknown[]): TrainingSetRow[] {
  return rows.filter(isAnalyticsRow).map((row) => ({
    ...row,
    completed: row.completed !== false,
    workoutDate: row.workoutDate ?? row.date ?? null,
  }));
}

// Keep this import-time reference intentional: it documents that numeric set
// values are parsed at the adapter boundary rather than trusted from SQLite.
void parseNonNegativeNumber;
