import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  calculateTrainingAnalytics,
  parseMuscleList,
  trainingAnalyticsFallback,
  type TrainingSetRow,
} from "../../lib/training";

function row(overrides: Partial<TrainingSetRow> = {}): TrainingSetRow {
  return {
    workoutId: "workout-1",
    workoutDate: "2026-08-09",
    exerciseId: "exercise-1",
    setType: "working",
    completed: true,
    load: "20",
    loadUnit: "kg",
    reps: 10,
    ...overrides,
  };
}

describe("training analytics", () => {
  it("parses metadata safely and ignores malformed JSON", () => {
    assert.deepEqual(parseMuscleList('["Chest", "Pectoralis Major"]'), [
      "chest",
      "pectoralis major",
    ]);
    assert.deepEqual(parseMuscleList("not-json"), []);
    assert.deepEqual(parseMuscleList('{"muscle":"Chest"}'), []);
  });

  it("weights primary and secondary coverage while preserving direct sets", () => {
    const result = calculateTrainingAnalytics(
      [
        row({
          workoutId: "bench-workout",
          primaryMuscles: '["Chest"]',
          secondaryMuscles: '["Triceps"]',
          load: "100",
          reps: 5,
        }),
        row({
          workoutId: "bench-workout",
          primaryMuscles: '["Chest"]',
          secondaryMuscles: '["Triceps"]',
          load: "100",
          reps: 5,
        }),
      ],
      { targetDate: "2026-08-09" }
    );

    const chest = result.sevenDay.bodyPartCoverage.find((item) => item.muscleGroup === "chest");
    const arms = result.sevenDay.bodyPartCoverage.find((item) => item.muscleGroup === "arms");
    assert.deepEqual(chest, {
      muscleGroup: "chest",
      primarySets: 2,
      directSets: 2,
      secondarySets: 0,
      totalEstimatedSets: 2,
      estimatedSets: 2,
      tonnageKg: 1000,
      lastTrainedDate: "2026-08-09",
      lastDirectTrainedDate: "2026-08-09",
    });
    assert.equal(arms?.directSets, 0);
    assert.equal(arms?.secondarySets, 2);
    assert.equal(arms?.totalEstimatedSets, 1);
    assert.equal(arms?.tonnageKg, 500);
    assert.equal(result.sevenDay.strengthTonnageKg, 1000);
  });

  it("returns 7/28-day totals, cardio metrics, and last trained dates", () => {
    const result = calculateTrainingAnalytics(
      [
        row({
          workoutId: "old",
          workoutDate: "2026-07-20",
          primaryMuscles: '["Legs"]',
        }),
        row({
          workoutId: "recent-strength",
          workoutDate: "2026-08-08",
          primaryMuscles: '["Back"]',
        }),
        row({
          workoutId: "recent-cardio",
          workoutDate: "2026-08-09",
          exerciseType: "cardio",
          muscleGroup: "Cardio",
          load: "0",
          loadUnit: "none",
          reps: null,
          durationSeconds: 1800,
          distance: "5",
          distanceUnit: "km",
        }),
      ],
      { targetDate: "2026-08-09" }
    );

    assert.equal(result.sevenDay.workouts, 2);
    assert.equal(result.sevenDay.completedSets, 2);
    assert.equal(result.sevenDay.cardioMinutes, 30);
    assert.equal(result.sevenDay.cardioDistanceKm, 5);
    assert.equal(result.sevenDay.strengthTonnageKg, 200);
    assert.equal(result.sevenDay.lastTrainedDates.legs, null);
    assert.equal(result.twentyEightDay.workouts, 3);
    assert.equal(result.twentyEightDay.lastTrainedDates.legs, "2026-07-20");
    assert.equal(result.last7Days, result.sevenDay);
  });

  it("includes explicit HIIT muscle metadata in body-part coverage", () => {
    const result = calculateTrainingAnalytics(
      [
        row({
          exerciseType: "hiit",
          muscleGroup: "hiit",
          primaryMuscles: '["Legs"]',
          setType: "interval",
          load: "0",
          loadUnit: "none",
          reps: null,
          durationSeconds: 30,
        }),
      ],
      { targetDate: "2026-08-09" }
    );

    const legs = result.sevenDay.bodyPartCoverage.find((item) => item.muscleGroup === "legs");
    assert.equal(legs?.directSets, 1);
    assert.equal(legs?.totalEstimatedSets, 1);
    assert.equal(result.sevenDay.cardioMinutes, 0.5);
    assert.equal(result.sevenDay.strengthTonnageKg, 0);
  });

  it("does not let two recent arm sets outrank untouched legs and core", () => {
    const rows: TrainingSetRow[] = [
      row({
        workoutId: "arms-yesterday",
        workoutDate: "2026-08-08",
        primaryMuscles: '["Arms"]',
        load: "10",
        reps: 10,
      }),
      row({
        workoutId: "arms-yesterday",
        workoutDate: "2026-08-08",
        primaryMuscles: '["Arms"]',
        load: "10",
        reps: 10,
      }),
      ...(["Chest", "Back", "Shoulders"] as const).map((muscleGroup, index) =>
        row({
          workoutId: `older-${index}`,
          workoutDate: "2026-08-04",
          primaryMuscles: JSON.stringify([muscleGroup]),
          load: "20",
          reps: 10,
        })
      ),
    ];

    const result = calculateTrainingAnalytics(rows, {
      targetDate: "2026-08-09",
      recommendationLimit: 3,
    });
    const groups = result.recommendations.map((recommendation) => recommendation.muscleGroup);
    assert.deepEqual(groups, ["legs", "core", "chest"]);
    assert.equal(groups.includes("arms"), false);
    assert.match(result.recommendations[0].confidenceText, /low recent volume/);
    assert.match(result.recommendations[0].confidenceText, /not trained in the last/);
  });

  it("returns a typed cold-start and query-error-safe fallback", () => {
    const coldStart = calculateTrainingAnalytics([], { targetDate: "2026-08-09" });
    assert.equal(coldStart.coldStart, true);
    assert.deepEqual(
      coldStart.recommendations.map((item) => item.muscleGroup),
      ["Full Body", "Upper Body", "Lower Body"]
    );

    const fallback = trainingAnalyticsFallback("2026-08-09");
    assert.equal(fallback.fallbackUsed, true);
    assert.equal(fallback.sevenDay.rollingWindowDays, 7);
    assert.equal(fallback.twentyEightDay.rollingWindowDays, 28);
    assert.equal(fallback.recommendations[0].muscleGroup, "Full Body");
  });
});
