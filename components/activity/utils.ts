export type DistanceUnit = "km" | "mi" | "m" | "yd";

export type ActivityValidationCode =
  | "duration"
  | "distance"
  | "distanceUnit"
  | "heartRateAvg"
  | "heartRateMax"
  | "heartRateOrder"
  | "calories";

export type ActivityDraftErrors = Partial<
  Record<ActivityValidationCode, ActivityValidationCode>
>;

/** Parse MM:SS, HH:MM:SS, or a plain number of seconds for mobile entry. */
export function parseDurationInput(value: string): number | null {
  const trimmed = value.trim();
  if (!/^\d+(?::\d{1,2}){0,2}$/.test(trimmed)) return null;

  const parts = trimmed.split(":").map(Number);
  if (parts.some((part) => !Number.isInteger(part) || part < 0)) return null;

  if (parts.length === 1) return parts[0];
  if (parts.length === 2) {
    const [minutes, seconds] = parts;
    return seconds < 60 ? minutes * 60 + seconds : null;
  }

  const [hours, minutes, seconds] = parts;
  return minutes < 60 && seconds < 60 ? hours * 3600 + minutes * 60 + seconds : null;
}

export function formatDurationInput(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "";
  const rounded = Math.round(seconds);
  const hours = Math.floor(rounded / 3600);
  const minutes = Math.floor((rounded % 3600) / 60);
  const remainder = rounded % 60;
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`
    : `${minutes}:${String(remainder).padStart(2, "0")}`;
}

function parseOptionalNumber(value: string): number | null {
  if (value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/** Return a derived metric only when both source values are strictly positive. */
export function derivePaceOrSpeed(
  distanceValue: string,
  durationSeconds: number | null,
  unit: DistanceUnit
): { kind: "pace" | "speed"; value: string; unit: DistanceUnit } | null {
  const distance = parseOptionalNumber(distanceValue);
  if (distance === null || distance <= 0 || durationSeconds === null || durationSeconds <= 0) {
    return null;
  }

  if (unit === "km" || unit === "mi") {
    return {
      kind: "pace",
      value: formatDurationInput(durationSeconds / distance),
      unit,
    };
  }

  return {
    kind: "speed",
    value: ((distance / durationSeconds) * 3600).toFixed(2),
    unit,
  };
}

export function validateActivityDraft(input: {
  duration: string;
  distance: string;
  distanceUnit: DistanceUnit;
  heartRateAvg: string;
  heartRateMax: string;
  calories: string;
  requireDuration?: boolean;
}): ActivityDraftErrors {
  const errors: ActivityDraftErrors = {};
  const duration = input.duration.trim() === "" ? null : parseDurationInput(input.duration);
  const distance = parseOptionalNumber(input.distance);

  if (input.duration.trim() !== "" && (duration === null || duration <= 0)) {
    errors.duration = "duration";
  }
  if (input.requireDuration && (duration === null || duration <= 0)) {
    errors.duration = "duration";
  }

  if (input.distance.trim() !== "" && (distance === null || distance <= 0)) {
    errors.distance = "distance";
  }
  if (input.distance.trim() !== "" && !input.distanceUnit) {
    errors.distanceUnit = "distanceUnit";
  }
  if (duration === null && (distance === null || distance <= 0)) {
    errors.duration = "duration";
  }

  const heartRateAvg = parseOptionalNumber(input.heartRateAvg);
  const heartRateMax = parseOptionalNumber(input.heartRateMax);
  if (
    heartRateAvg !== null &&
    (!Number.isInteger(heartRateAvg) || heartRateAvg < 30 || heartRateAvg > 250)
  ) {
    errors.heartRateAvg = "heartRateAvg";
  }
  if (
    heartRateMax !== null &&
    (!Number.isInteger(heartRateMax) || heartRateMax < 30 || heartRateMax > 250)
  ) {
    errors.heartRateMax = "heartRateMax";
  }
  if (
    heartRateAvg !== null &&
    heartRateMax !== null &&
    heartRateMax < heartRateAvg
  ) {
    errors.heartRateOrder = "heartRateOrder";
  }

  const calories = parseOptionalNumber(input.calories);
  if (calories !== null && (!Number.isInteger(calories) || calories < 0)) {
    errors.calories = "calories";
  }

  return errors;
}
