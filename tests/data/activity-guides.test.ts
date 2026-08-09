import assert from "node:assert/strict";
import { it } from "node:test";
import { buildExerciseGuide } from "../../lib/exercises/guides";

const activities = [
  ["treadmill-walk-run", "treadmill", "cardio"],
  ["stationary-bike", "stationary-bike", "cardio"],
  ["rowing-machine", "rowing-machine", "cardio"],
  ["elliptical", "elliptical", "cardio"],
  ["stair-climber", "stair-climber", "cardio"],
  ["hiit-circuit", "bodyweight", "hiit"],
] as const;

it("provides local bilingual guides and typed patterns for seeded activities", () => {
  for (const [canonicalName, equipment, movementPattern] of activities) {
    const guide = buildExerciseGuide({
      canonicalName,
      nameEn: canonicalName,
      nameZh: canonicalName,
      muscleGroup: "cardio",
      equipment,
    });

    assert.equal(guide.movementPattern, movementPattern);
    assert.ok(guide.instructions.en.length > 0);
    assert.ok(guide.instructions["zh-TW"].length > 0);
    assert.deepEqual(guide.primaryMuscles, []);
    assert.deepEqual(guide.secondaryMuscles, []);
  }
});
