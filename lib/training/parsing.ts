import { BODY_PARTS, type BodyPart, type TrainingSetRow } from "./types";

export const SECONDARY_SET_WEIGHT = 0.5;
export const WORKING_LIKE_SET_TYPES = new Set([
  "working",
  "drop",
  "failure",
  "amrap",
]);

const BODY_PART_ALIASES: Record<BodyPart, string[]> = {
  chest: ["chest", "pec", "pectoralis"],
  back: ["back", "lat", "lats", "trapezius", "trap", "rhomboid", "erector"],
  shoulders: ["shoulder", "deltoid", "delt", "rotator cuff"],
  arms: ["arm", "biceps", "triceps", "forearm"],
  legs: [
    "leg",
    "quadriceps",
    "quad",
    "hamstring",
    "glute",
    "calf",
    "calves",
    "adductor",
    "abductor",
  ],
  core: ["core", "ab", "abs", "abdominal", "oblique"],
};

function cleanText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value.trim().toLowerCase().replace(/[\u2019']/g, "'");
  return cleaned.length > 0 ? cleaned : null;
}

export function parseMuscleList(value: unknown): string[] {
  let parsed = value;

  if (typeof value === "string") {
    try {
      parsed = JSON.parse(value);
    } catch {
      return [];
    }
  }

  if (!Array.isArray(parsed)) return [];

  return parsed
    .map(cleanText)
    .filter((muscle): muscle is string => muscle !== null);
}

export function normalizeBodyPart(value: unknown): BodyPart | null {
  const cleaned = cleanText(value);
  if (!cleaned) return null;

  for (const bodyPart of BODY_PARTS) {
    if (
      cleaned === bodyPart ||
      BODY_PART_ALIASES[bodyPart].some(
        (alias) => cleaned === alias || cleaned.includes(alias)
      )
    ) {
      return bodyPart;
    }
  }

  return null;
}

export function uniqueBodyParts(values: unknown): BodyPart[] {
  const result: BodyPart[] = [];
  for (const value of parseMuscleList(values)) {
    const bodyPart = normalizeBodyPart(value);
    if (bodyPart && !result.includes(bodyPart)) result.push(bodyPart);
  }
  return result;
}

export function isCompleted(row: TrainingSetRow): boolean {
  return row.completed !== false;
}

export function isWorkingLikeSet(row: TrainingSetRow): boolean {
  return WORKING_LIKE_SET_TYPES.has((row.setType ?? "working").toLowerCase());
}

export function parseNonNegativeNumber(value: unknown): number | null {
  if (typeof value === "string" && value.trim() === "") return null;
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

export function loadInKg(load: unknown, loadUnit: unknown): number {
  const value = parseNonNegativeNumber(load);
  if (value === null) return 0;

  switch (String(loadUnit ?? "kg").toLowerCase()) {
    case "lb":
      return value * 0.45359237;
    case "kg":
      return value;
    case "bodyweight":
    case "none":
    default:
      return 0;
  }
}

export function tonnageInKg(row: TrainingSetRow): number {
  const reps = parseNonNegativeNumber(row.reps);
  if (reps === null) return 0;
  return loadInKg(row.load, row.loadUnit) * reps;
}

export function distanceInKm(distance: unknown, unit: unknown): number {
  const value = parseNonNegativeNumber(distance);
  if (value === null) return 0;

  switch (String(unit ?? "km").toLowerCase()) {
    case "mi":
      return value * 1.609344;
    case "m":
      return value / 1000;
    case "yd":
      return value * 0.0009144;
    case "km":
    default:
      return value;
  }
}

export function durationInMinutes(durationSeconds: unknown): number {
  const seconds = parseNonNegativeNumber(durationSeconds);
  return seconds === null ? 0 : seconds / 60;
}

export function rowDate(row: TrainingSetRow): string | null {
  const value = row.workoutDate ?? row.date;
  if (typeof value !== "string") return null;
  const match = value.match(/^\d{4}-\d{2}-\d{2}/);
  return match ? match[0] : null;
}

export function exerciseType(row: TrainingSetRow): "strength" | "cardio" | "hiit" {
  const type = String(row.exerciseType ?? "").trim().toLowerCase();
  if (type === "cardio" || type === "hiit") return type;

  const group = String(row.muscleGroup ?? "").trim().toLowerCase();
  if (group === "cardio" || group === "conditioning") return "cardio";
  if (group === "hiit") return "hiit";

  // This keeps the current schema useful before exercise_type lands while
  // avoiding classification of ordinary strength rows with rest durations.
  if (
    (row.loadUnit ?? "").toLowerCase() === "none" &&
    (row.durationSeconds !== null && row.durationSeconds !== undefined ||
      row.distance !== null && row.distance !== undefined)
  ) {
    return "cardio";
  }

  return "strength";
}

export function mappedBodyParts(row: TrainingSetRow): {
  primary: BodyPart[];
  secondary: BodyPart[];
  hasExplicitMetadata: boolean;
} {
  const primaryValue = row.primaryMuscles ?? row.metadata?.primaryMuscles;
  const secondaryValue = row.secondaryMuscles ?? row.metadata?.secondaryMuscles;
  const primary = uniqueBodyParts(primaryValue);
  const secondary = uniqueBodyParts(secondaryValue).filter(
    (bodyPart) => !primary.includes(bodyPart)
  );
  const hasExplicitMetadata =
    parseMuscleList(primaryValue).length > 0 || parseMuscleList(secondaryValue).length > 0;

  if (exerciseType(row) !== "strength") {
    return { primary, secondary, hasExplicitMetadata };
  }

  const fallback = normalizeBodyPart(row.muscleGroup);
  return {
    primary: primary.length > 0 ? primary : fallback ? [fallback] : [],
    secondary,
    hasExplicitMetadata,
  };
}
