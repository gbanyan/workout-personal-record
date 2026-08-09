import type { DistanceUnit } from "./utils";

export type ActivityType = "cardio" | "hiit";

export type ActivityMetricValues = {
  calories: string;
  heartRateAvg: string;
  heartRateMax: string;
};

export type ActivityFieldTranslations = {
  duration: string;
  durationHint: string;
  distance: string;
  distanceUnit: string;
  distanceUnits: Record<DistanceUnit, string>;
  calories: string;
  heartRate: string;
  heartRateAvg: string;
  heartRateMax: string;
  optional: string;
  pace: string;
  speed: string;
  save: string;
  saving: string;
  saved: string;
  saveError: string;
  validationSummary: string;
  invalidDuration: string;
  invalidDistance: string;
  distanceUnitRequired: string;
  invalidHeartRate: string;
  heartRateOrder: string;
  invalidCalories: string;
};

export type CardioLoggerTranslations = ActivityFieldTranslations;

export type HiitLoggerTranslations = ActivityFieldTranslations & {
  interval: string;
  recovery: string;
  addRound: string;
  removeRow: string;
  round: string;
};
